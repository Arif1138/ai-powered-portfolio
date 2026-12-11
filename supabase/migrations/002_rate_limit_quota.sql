-- BEYOND THE CODE — Persistent Atomic Rate Limiting & Daily AI Quota (Supabase PostgreSQL)
create table if not exists public.api_rate_limit_counters (
  bucket_key text primary key,
  request_count integer not null default 0,
  window_expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_api_rate_limit_counters_expires
  on public.api_rate_limit_counters (window_expires_at);

create or replace function public.consume_api_rate_limit(
  p_scope text,
  p_client_hash text,
  p_per_minute_limit integer,
  p_daily_quota integer,
  p_now timestamptz default now()
)
returns table (
  allowed boolean,
  reason text,
  retry_after_seconds integer,
  remaining_per_minute integer,
  remaining_daily integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_minute_bucket text;
  v_daily_bucket text;
  v_minute_start timestamptz;
  v_minute_expires timestamptz;
  v_daily_expires timestamptz;
  v_daily_count integer;
  v_minute_count integer;
  v_retry integer;
begin
  v_minute_start := date_trunc('minute', p_now at time zone 'UTC') at time zone 'UTC';
  v_minute_expires := v_minute_start + interval '2 minutes';
  v_daily_expires := (date_trunc('day', p_now at time zone 'UTC') + interval '2 days') at time zone 'UTC';

  v_daily_bucket := p_scope || ':day:' || to_char(p_now at time zone 'UTC', 'YYYY-MM-DD');
  v_minute_bucket := p_scope || ':min:' || p_client_hash || ':' || to_char(p_now at time zone 'UTC', 'YYYYMMDDHH24MI');

  -- Ensure both counter rows exist before deterministic row-level locking
  insert into public.api_rate_limit_counters (bucket_key, request_count, window_expires_at, updated_at)
  values (v_daily_bucket, 0, v_daily_expires, p_now)
  on conflict (bucket_key) do nothing;

  insert into public.api_rate_limit_counters (bucket_key, request_count, window_expires_at, updated_at)
  values (v_minute_bucket, 0, v_minute_expires, p_now)
  on conflict (bucket_key) do nothing;

  -- Lock in fixed order (daily first, then minute) to prevent deadlocks across serverless instances
  select request_count
    into v_daily_count
    from public.api_rate_limit_counters
   where bucket_key = v_daily_bucket
   for update;

  select request_count
    into v_minute_count
    from public.api_rate_limit_counters
   where bucket_key = v_minute_bucket
   for update;

  if v_daily_count >= p_daily_quota then
    return query select
      false,
      'daily-quota-exceeded'::text,
      3600,
      0,
      0;
    return;
  end if;

  if v_minute_count >= p_per_minute_limit then
    v_retry := greatest(
      1,
      ceil(extract(epoch from ((v_minute_start + interval '1 minute') - p_now)))::integer
    );
    return query select
      false,
      'per-minute-limit'::text,
      v_retry,
      0,
      greatest(0, p_daily_quota - v_daily_count);
    return;
  end if;

  update public.api_rate_limit_counters
     set request_count = request_count + 1,
         updated_at = p_now
   where bucket_key = v_daily_bucket;

  update public.api_rate_limit_counters
     set request_count = request_count + 1,
         updated_at = p_now
   where bucket_key = v_minute_bucket;

  -- Opportunistic cleanup of expired counters older than 2 days
  delete from public.api_rate_limit_counters
   where window_expires_at < (p_now - interval '2 days');

  return query select
    true,
    null::text,
    null::integer,
    greatest(0, p_per_minute_limit - (v_minute_count + 1)),
    greatest(0, p_daily_quota - (v_daily_count + 1));
end;
$$;

-- Least-privilege security & role locks (public/anon/authenticated have zero access)
alter table public.api_rate_limit_counters enable row level security;

revoke all on table public.api_rate_limit_counters from public, anon, authenticated;
revoke execute on function public.consume_api_rate_limit(text, text, integer, integer, timestamptz) from public, anon, authenticated;

grant usage on schema public to service_role;
grant select, insert, update, delete on table public.api_rate_limit_counters to service_role;
grant execute on function public.consume_api_rate_limit(text, text, integer, integer, timestamptz) to service_role;
