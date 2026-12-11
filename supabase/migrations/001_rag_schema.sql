-- BEYOND THE CODE — Hybrid RAG Schema (Supabase PostgreSQL + pgvector)
create extension if not exists vector;

create table if not exists public.knowledge_documents (
  id uuid primary key default gen_random_uuid(),
  source_key text not null unique,
  source_title text not null,
  source_type text not null check (
    source_type in ('profile', 'cv', 'repo_metadata', 'readme', 'source_code')
  ),
  repository text,
  file_path text,
  commit_sha text,
  public_url text not null,
  content_hash text not null,
  structured_meta jsonb not null default '{}'::jsonb,
  last_indexed_at timestamptz not null default now()
);

create table if not exists public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.knowledge_documents(id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  token_count integer not null,
  embedding vector(768) not null,
  fts tsvector generated always as (to_tsvector('english', content)) stored,
  unique (document_id, chunk_index)
);

create index if not exists idx_knowledge_chunks_embedding_hnsw
  on public.knowledge_chunks
  using hnsw (embedding vector_cosine_ops);

create index if not exists idx_knowledge_chunks_fts_gin
  on public.knowledge_chunks
  using gin (fts);

create index if not exists idx_knowledge_documents_source_key
  on public.knowledge_documents (source_key);

-- Hybrid semantic + full-text search using Reciprocal Rank Fusion (RRF)
create or replace function public.match_knowledge_hybrid(
  query_embedding vector(768),
  query_text text,
  match_count integer default 8,
  semantic_weight double precision default 0.65,
  fts_weight double precision default 0.35
)
returns table (
  chunk_id uuid,
  document_id uuid,
  source_key text,
  source_title text,
  source_type text,
  repository text,
  file_path text,
  commit_sha text,
  public_url text,
  content text,
  structured_meta jsonb,
  similarity double precision,
  fts_rank double precision,
  combined_score double precision
)
language sql
stable
as $$
  with semantic_candidates as (
    select
      kc.id,
      kc.document_id,
      kc.content,
      1.0 - (kc.embedding <=> query_embedding) as sim,
      row_number() over (order by kc.embedding <=> query_embedding asc) as sem_rank
    from public.knowledge_chunks kc
    order by kc.embedding <=> query_embedding asc
    limit greatest(match_count * 3, 20)
  ),
  fts_candidates as (
    select
      kc.id,
      kc.document_id,
      kc.content,
      ts_rank_cd(kc.fts, websearch_to_tsquery('english', query_text)) as rank_val,
      row_number() over (
        order by ts_rank_cd(kc.fts, websearch_to_tsquery('english', query_text)) desc
      ) as txt_rank
    from public.knowledge_chunks kc
    where query_text <> ''
      and kc.fts @@ websearch_to_tsquery('english', query_text)
    limit greatest(match_count * 3, 20)
  ),
  fused as (
    select
      coalesce(s.id, f.id) as id,
      coalesce(s.document_id, f.document_id) as document_id,
      coalesce(s.content, f.content) as content,
      coalesce(s.sim, 0.0) as similarity,
      coalesce(f.rank_val, 0.0) as fts_rank,
      coalesce(semantic_weight / (60.0 + s.sem_rank), 0.0)
        + coalesce(fts_weight / (60.0 + f.txt_rank), 0.0) as rrf_score
    from semantic_candidates s
    full outer join fts_candidates f on s.id = f.id
  )
  select
    fused.id as chunk_id,
    kd.id as document_id,
    kd.source_key,
    kd.source_title,
    kd.source_type,
    kd.repository,
    kd.file_path,
    kd.commit_sha,
    kd.public_url,
    fused.content,
    kd.structured_meta,
    fused.similarity,
    fused.fts_rank,
    fused.rrf_score as combined_score
  from fused
  join public.knowledge_documents kd on kd.id = fused.document_id
  order by fused.rrf_score desc
  limit match_count;
$$;

-- Security & Role Privileges (least-privilege lock down for public/anon/authenticated)
alter table public.knowledge_documents enable row level security;
alter table public.knowledge_chunks enable row level security;

revoke all on table public.knowledge_documents from public, anon, authenticated;
revoke all on table public.knowledge_chunks from public, anon, authenticated;
revoke execute on function public.match_knowledge_hybrid(vector(768), text, integer, double precision, double precision) from public, anon, authenticated;

grant usage on schema public to service_role;
grant select, insert, update, delete on table public.knowledge_documents to service_role;
grant select, insert, update, delete on table public.knowledge_chunks to service_role;
grant execute on function public.match_knowledge_hybrid(vector(768), text, integer, double precision, double precision) to service_role;
