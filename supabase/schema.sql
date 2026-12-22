-- LexGuard: EU GDPR & EU AI Act Compliance RAG Schema
-- Run this once in the Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)

create extension if not exists vector;
create extension if not exists pgcrypto;

-- 1. Pre-indexed Regulatory Corpus
create table if not exists regulations (
  id uuid primary key default gen_random_uuid(),
  code text unique not null, -- e.g. 'GDPR', 'EU_AI_ACT'
  title text not null,
  jurisdiction text not null default 'EU',
  version text not null,
  created_at timestamptz not null default now()
);

create table if not exists regulation_chunks (
  id uuid primary key default gen_random_uuid(),
  regulation_id uuid not null references regulations(id) on delete cascade,
  regulation_code text not null,
  article_ref text not null,
  article_number text, -- e.g. '14', '22', 'Annex III'
  source_type text not null default 'official' check (source_type in ('official', 'digest')),
  is_binding boolean not null default true,
  heading text not null,
  topic text not null,
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  embedding vector(768) not null,
  fts tsvector generated always as (
    to_tsvector('english', coalesce(article_ref, '') || ' ' || coalesce(heading, '') || ' ' || coalesce(content, ''))
  ) stored,
  created_at timestamptz not null default now(),
  unique (regulation_code, article_ref, heading)
);

-- 2. Isolated Client Workspaces & Uploaded Documents
create table if not exists workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid, -- references auth.users(id) when Supabase Auth is enabled
  is_demo boolean not null default false,
  name text not null,
  client_name text not null,
  description text,
  frameworks text[] not null default array['GDPR', 'EU_AI_ACT'],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists client_documents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  filename text not null,
  mime_type text not null,
  char_count int not null default 0,
  chunk_count int not null default 0,
  page_count int not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists client_chunks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  document_id uuid not null references client_documents(id) on delete cascade,
  filename text not null,
  chunk_index int not null,
  page_number int not null default 1,
  section_heading text,
  content text not null,
  embedding vector(768) not null,
  fts tsvector generated always as (
    to_tsvector('simple', coalesce(section_heading, '') || ' ' || coalesce(content, ''))
  ) stored,
  created_at timestamptz not null default now()
);

-- 3. Compliance Audit Runs & Structured Findings
create table if not exists audit_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  frameworks text[] not null,
  status text not null default 'completed' check (status in ('running', 'completed', 'partial', 'failed')),
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists audit_findings (
  id uuid primary key default gen_random_uuid(),
  audit_run_id uuid not null references audit_runs(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  framework text not null,
  requirement_key text not null,
  requirement_title text not null,
  article_ref text not null,
  status text not null check (status in ('Compliant', 'Partial', 'Missing', 'Conflict')),
  severity text not null check (severity in ('High', 'Medium', 'Low')),
  analysis text not null,
  statute_quote text not null,
  client_quote text,
  client_source text,
  remediation text not null,
  quote_verified boolean not null default true,
  model text,
  prompt_version text,
  review_status text not null default 'pending' check (review_status in ('pending', 'accepted', 'edited', 'rejected')),
  reviewer_notes text,
  cited_regulation_chunk_ids uuid[] not null default '{}',
  cited_client_chunk_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

-- 4. Grounded Q&A Chat History
create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  citations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 4b. EU AI Act Risk Tier Classifications
create table if not exists risk_classifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  mode text not null check (mode in ('questionnaire', 'auto_rag')),
  system_name text not null,
  system_description text not null default '',
  operator_role text not null check (operator_role in ('Provider', 'Deployer', 'Importer', 'Distributor')),
  risk_tier text not null check (risk_tier in ('Prohibited', 'High-Risk', 'Limited-Risk', 'Minimal-Risk')),
  gpai_flag text not null default 'none' check (gpai_flag in ('none', 'gpai', 'gpai_systemic')),
  art6_derogation_claimed boolean not null default false,
  confidence text not null default 'High' check (confidence in ('High', 'Medium', 'Low')),
  summary text not null,
  rationale text not null,
  penalty_tier text not null,
  compliance_deadline text not null,
  triggered_provisions jsonb not null default '[]'::jsonb,
  obligations jsonb not null default '[]'::jsonb,
  citations jsonb not null default '[]'::jsonb,
  answers jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_risk_classifications_workspace
  on risk_classifications (workspace_id, created_at desc);

-- 5. Indexes (HNSW for cosine similarity + GIN for keyword search)
create index if not exists idx_regulation_chunks_embedding
  on regulation_chunks using hnsw (embedding vector_cosine_ops);
create index if not exists idx_regulation_chunks_fts
  on regulation_chunks using gin (fts);
create index if not exists idx_regulation_chunks_code
  on regulation_chunks (regulation_code);
create index if not exists idx_regulation_chunks_article
  on regulation_chunks (regulation_code, article_number);

-- Note: Intentionally omit a global HNSW index on client_chunks so per-workspace
-- exact vector scans over idx_client_chunks_workspace achieve 100% recall across tenants.
create index if not exists idx_client_chunks_fts
  on client_chunks using gin (fts);
create index if not exists idx_client_chunks_workspace
  on client_chunks (workspace_id);

create index if not exists idx_audit_runs_workspace
  on audit_runs (workspace_id, created_at desc);
create index if not exists idx_audit_findings_run
  on audit_findings (audit_run_id);
create index if not exists idx_chat_messages_workspace
  on chat_messages (workspace_id, created_at asc);

-- 6. Hybrid Search RPC: Regulation Corpus (Vector + Full-Text RRF)
create or replace function match_regulation_chunks(
  query_text text,
  query_embedding vector(768),
  filter_frameworks text[] default array['GDPR', 'EU_AI_ACT'],
  match_count int default 6
)
returns table (
  id uuid,
  regulation_code text,
  article_ref text,
  heading text,
  topic text,
  content text,
  similarity float,
  rrf_score float
)
language sql stable
security invoker
as $$
with vector_hits as (
  select
    rc.id,
    1 - (rc.embedding <=> query_embedding) as sim,
    row_number() over (order by rc.embedding <=> query_embedding) as v_rank
  from regulation_chunks rc
  where rc.regulation_code = any(filter_frameworks)
  order by rc.embedding <=> query_embedding
  limit least(match_count * 3, 30)
),
fts_hits as (
  select
    rc.id,
    row_number() over (order by ts_rank_cd(rc.fts, websearch_to_tsquery('english', query_text)) desc) as f_rank
  from regulation_chunks rc
  where rc.regulation_code = any(filter_frameworks)
    and rc.fts @@ websearch_to_tsquery('english', query_text)
  order by ts_rank_cd(rc.fts, websearch_to_tsquery('english', query_text)) desc
  limit least(match_count * 3, 30)
),
combined as (
  select
    coalesce(v.id, f.id) as id,
    coalesce(v.sim, 0.0) as sim,
    coalesce(1.0 / (60 + v.v_rank), 0.0) + coalesce(1.0 / (60 + f.f_rank), 0.0) as score
  from vector_hits v
  full outer join fts_hits f on v.id = f.id
)
select
  rc.id,
  rc.regulation_code,
  rc.article_ref,
  rc.heading,
  rc.topic,
  rc.content,
  c.sim::float as similarity,
  c.score::float as rrf_score
from combined c
join regulation_chunks rc on rc.id = c.id
order by c.score desc, c.sim desc
limit match_count;
$$;

-- 7. Hybrid Search RPC: Isolated Client Policy Chunks (Vector + Full-Text RRF)
create or replace function match_client_chunks(
  target_workspace_id uuid,
  query_text text,
  query_embedding vector(768),
  match_count int default 6
)
returns table (
  id uuid,
  document_id uuid,
  filename text,
  chunk_index int,
  page_number int,
  section_heading text,
  content text,
  similarity float,
  rrf_score float
)
language sql stable
security invoker
as $$
with vector_hits as (
  select
    cc.id,
    1 - (cc.embedding <=> query_embedding) as sim,
    row_number() over (order by cc.embedding <=> query_embedding) as v_rank
  from client_chunks cc
  where cc.workspace_id = target_workspace_id
  order by cc.embedding <=> query_embedding
  limit least(match_count * 3, 30)
),
fts_hits as (
  select
    cc.id,
    row_number() over (order by ts_rank_cd(cc.fts, websearch_to_tsquery('simple', query_text)) desc) as f_rank
  from client_chunks cc
  where cc.workspace_id = target_workspace_id
    and cc.fts @@ websearch_to_tsquery('simple', query_text)
  order by ts_rank_cd(cc.fts, websearch_to_tsquery('simple', query_text)) desc
  limit least(match_count * 3, 30)
),
combined as (
  select
    coalesce(v.id, f.id) as id,
    coalesce(v.sim, 0.0) as sim,
    coalesce(1.0 / (60 + v.v_rank), 0.0) + coalesce(1.0 / (60 + f.f_rank), 0.0) as score
  from vector_hits v
  full outer join fts_hits f on v.id = f.id
)
select
  cc.id,
  cc.document_id,
  cc.filename,
  cc.chunk_index,
  cc.page_number,
  cc.section_heading,
  cc.content,
  c.sim::float as similarity,
  c.score::float as rrf_score
from combined c
join client_chunks cc on cc.id = c.id
order by c.score desc, c.sim desc
limit match_count;
$$;
