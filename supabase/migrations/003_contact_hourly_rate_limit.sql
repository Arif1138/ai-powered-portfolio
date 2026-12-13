-- BEYOND THE CODE — Dedicated Atomic Hourly & Daily Quota RPC for Contact Form
-- Uses the existing public.api_rate_limit_counters table with strict least-privilege locks.

create or replace function public.consume_contact_rate_limit(
  p_client_hash text,
  p_per_hour_limit integer default 3,
  p_daily_quota integer default 20,
  p_now timestamptz default now()
)
returns table (
  allowed boolean,
  reason text,
  retry_after_seconds integer,
  remaining_per_hour integer,
  remaining_daily integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hour_start timestamptz;
  v_hour_bucket text;
  v_daily_bucket text;
  v_hour_expires timestamptz;
  v_daily_expires timestamptz;
  v_daily_count integer;
  v_hour_count integer;
  v_retry integer;
begin
  v_hour_start := date_trunc('hour', p_now at time zone 'UTC') at time zone 'UTC';
  v_hour_expires := v_hour_start + interval '2 hours';
  v_daily_expires := (date_trunc('day', p_now at time zone 'UTC') + interval '2 days') at time zone 'UTC';

  v_daily_bucket := 'contact:day:' || to_char(p_now at time zone 'UTC', 'YYYY-MM-DD');
  v_hour_bucket := 'contact:hour:' || p_client_hash || ':' || to_char(p_now at time zone 'UTC', 'YYYYMMDDHH24');

  insert into public.api_rate_limit_counters (bucket_key, request_count, window_expires_at, updated_at)
  values (v_daily_bucket, 0, v_daily_expires, p_now)
  on conflict (bucket_key) do nothing;

  insert into public.api_rate_limit_counters (bucket_key, request_count, window_expires_at, updated_at)
  values (v_hour_bucket, 0, v_hour_expires, p_now)
  on conflict (bucket_key) do nothing;

  -- Deterministic lock order prevents deadlocks across concurrent Vercel instances
  select request_count
    into v_daily_count
    from public.api_rate_limit_counters
   where bucket_key = v_daily_bucket
   for update;

  select request_count
    into v_hour_count
    from public.api_rate_limit_counters
   where bucket_key = v_hour_bucket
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

  if v_hour_count >= p_per_hour_limit then
    v_retry := greatest(
      1,
      ceil(extract(epoch from ((v_hour_start + interval '1 hour') - p_now)))::integer
    );
    return query select
      false,
      'per-hour-limit'::text,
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
   where bucket_key = v_hour_bucket;

  delete from public.api_rate_limit_counters
   where window_expires_at < (p_now - interval '2 days');

  return query select
    true,
    null::text,
    null::integer,
    greatest(0, p_per_hour_limit - (v_hour_count + 1)),
    greatest(0, p_daily_quota - (v_daily_count + 1));
end;
$$;

revoke execute on function public.consume_contact_rate_limit(text, integer, integer, timestamptz) from public, anon, authenticated;
grant execute on function public.consume_contact_rate_limit(text, integer, integer, timestamptz) to service_role;
