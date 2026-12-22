-- Incremental migration for existing LexGuard Supabase databases.
-- Safe to run idempotently in the Supabase SQL Editor.

-- 1. Metadata & multi-tenancy columns
alter table if exists workspaces
  add column if not exists owner_id uuid,
  add column if not exists is_demo boolean not null default false;

alter table if exists regulation_chunks
  add column if not exists article_number text,
  add column if not exists source_type text not null default 'official',
  add column if not exists is_binding boolean not null default true;

create index if not exists idx_regulation_chunks_article
  on regulation_chunks (regulation_code, article_number);

alter table if exists audit_runs
  add column if not exists status text not null default 'completed';

alter table if exists audit_findings
  add column if not exists quote_verified boolean not null default true,
  add column if not exists model text,
  add column if not exists prompt_version text,
  add column if not exists review_status text not null default 'pending',
  add column if not exists reviewer_notes text;

-- 1b. Ensure risk_classifications table exists on older deployments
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

-- 2. Drop global HNSW index on client_chunks so per-workspace exact scan has 100% recall
drop index if exists idx_client_chunks_embedding;

-- 3. Fix ORDER BY in FTS CTEs and mark RPCs security invoker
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

-- 4. Row-Level Security (RLS) policies (enable once Supabase Auth is configured)
alter table workspaces enable row level security;
alter table client_documents enable row level security;
alter table client_chunks enable row level security;
alter table audit_runs enable row level security;
alter table audit_findings enable row level security;
alter table chat_messages enable row level security;
alter table risk_classifications enable row level security;
alter table regulations enable row level security;
alter table regulation_chunks enable row level security;

drop policy if exists "regulations_read_all" on regulations;
create policy "regulations_read_all" on regulations
  for select using (true);

drop policy if exists "regulation_chunks_read_all" on regulation_chunks;
create policy "regulation_chunks_read_all" on regulation_chunks
  for select using (true);

drop policy if exists "workspaces_owner_or_demo_read" on workspaces;
create policy "workspaces_owner_or_demo_read" on workspaces
  for select using (is_demo = true or owner_id = auth.uid());

drop policy if exists "workspaces_owner_write" on workspaces;
create policy "workspaces_owner_write" on workspaces
  for all using (owner_id = auth.uid() and is_demo = false)
  with check (owner_id = auth.uid() and is_demo = false);

drop policy if exists "client_documents_workspace_access" on client_documents;
create policy "client_documents_workspace_access" on client_documents
  for all using (
    exists (
      select 1 from workspaces w
      where w.id = client_documents.workspace_id
        and (w.owner_id = auth.uid() or w.is_demo = true)
    )
  )
  with check (
    exists (
      select 1 from workspaces w
      where w.id = client_documents.workspace_id
        and w.owner_id = auth.uid()
        and w.is_demo = false
    )
  );

drop policy if exists "client_chunks_workspace_access" on client_chunks;
create policy "client_chunks_workspace_access" on client_chunks
  for all using (
    exists (
      select 1 from workspaces w
      where w.id = client_chunks.workspace_id
        and (w.owner_id = auth.uid() or w.is_demo = true)
    )
  )
  with check (
    exists (
      select 1 from workspaces w
      where w.id = client_chunks.workspace_id
        and w.owner_id = auth.uid()
        and w.is_demo = false
    )
  );

drop policy if exists "audit_runs_workspace_access" on audit_runs;
create policy "audit_runs_workspace_access" on audit_runs
  for all using (
    exists (
      select 1 from workspaces w
      where w.id = audit_runs.workspace_id
        and (w.owner_id = auth.uid() or w.is_demo = true)
    )
  )
  with check (
    exists (
      select 1 from workspaces w
      where w.id = audit_runs.workspace_id
        and w.owner_id = auth.uid()
        and w.is_demo = false
    )
  );

drop policy if exists "audit_findings_workspace_access" on audit_findings;
create policy "audit_findings_workspace_access" on audit_findings
  for all using (
    exists (
      select 1 from workspaces w
      where w.id = audit_findings.workspace_id
        and (w.owner_id = auth.uid() or w.is_demo = true)
    )
  )
  with check (
    exists (
      select 1 from workspaces w
      where w.id = audit_findings.workspace_id
        and w.owner_id = auth.uid()
        and w.is_demo = false
    )
  );

drop policy if exists "chat_messages_workspace_access" on chat_messages;
create policy "chat_messages_workspace_access" on chat_messages
  for all using (
    exists (
      select 1 from workspaces w
      where w.id = chat_messages.workspace_id
        and (w.owner_id = auth.uid() or w.is_demo = true)
    )
  )
  with check (
    exists (
      select 1 from workspaces w
      where w.id = chat_messages.workspace_id
        and w.owner_id = auth.uid()
        and w.is_demo = false
    )
  );

drop policy if exists "risk_classifications_workspace_access" on risk_classifications;
create policy "risk_classifications_workspace_access" on risk_classifications
  for all using (
    exists (
      select 1 from workspaces w
      where w.id = risk_classifications.workspace_id
        and (w.owner_id = auth.uid() or w.is_demo = true)
    )
  )
  with check (
    exists (
      select 1 from workspaces w
      where w.id = risk_classifications.workspace_id
        and w.owner_id = auth.uid()
        and w.is_demo = false
    )
  );
