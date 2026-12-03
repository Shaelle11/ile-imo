-- Ilé-ìmọ̀ schema.
--
-- Reconstructed from what the server reads and writes. Before running it against an
-- existing project, compare it with the live schema (Supabase dashboard → Database):
-- every statement is idempotent, but policy and function definitions will be replaced.

create extension if not exists vector;

-- One row per connected item: a repo, a drive folder, a recording, a database table.
create table if not exists public.sources (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  type       text not null,           -- connector id, e.g. 'github'
  title      text not null,           -- e.g. 'owner/repo'
  url        text,                    -- base URL used when rebuilding links
  created_at timestamptz not null default now()
);
create index if not exists sources_user_type_title on public.sources (user_id, type, title);

-- One row per indexed segment of text.
create table if not exists public.chunks (
  id         uuid primary key default gen_random_uuid(),
  source_id  uuid not null references public.sources (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  content    text not null,
  embedding  vector(768) not null,
  -- { provider, target: {...}, selector: { type: 'LineRange' | 'TimeRange' | 'Page' | 'TextQuote' | ... } }
  -- see server/lib/locator.js. Older rows may hold { file_path, branch, start_line, end_line }.
  locator    jsonb,
  created_at timestamptz not null default now()
);
create index if not exists chunks_source on public.chunks (source_id);
create index if not exists chunks_user on public.chunks (user_id);
create index if not exists chunks_embedding on public.chunks using hnsw (embedding vector_cosine_ops);

-- One row per linked service. Holds third-party access tokens: server-only.
create table if not exists public.connections (
  user_id      uuid not null references auth.users (id) on delete cascade,
  provider     text not null,
  access_token text not null,
  connected_at timestamptz not null default now(),
  primary key (user_id, provider)
);

-- Row-level security ---------------------------------------------------------
-- Users may read their own sources and chunks (the server's retrieval runs as the user).
-- connections has RLS on and NO policies, so only the service role can touch tokens;
-- the anon key in the browser can never read them.

alter table public.sources     enable row level security;
alter table public.chunks      enable row level security;
alter table public.connections enable row level security;

drop policy if exists "own sources" on public.sources;
create policy "own sources" on public.sources
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "own chunks" on public.chunks;
create policy "own chunks" on public.chunks
  for select to authenticated using (user_id = auth.uid());

-- Retrieval -------------------------------------------------------------------
-- SECURITY INVOKER: runs with the caller's rights, so the policies above apply.
-- match_user_id is kept for compatibility and as a second filter.

-- Matches the live definition (checked 2026-12-03); `security invoker` is the default, written out.
-- No `set search_path`: on Supabase pgvector often lives in the `extensions` schema, and
-- pinning the path to `public` would hide the <=> operator.

create or replace function public.match_chunks(
  query_embedding vector,
  match_user_id   uuid,
  match_count     integer default 5
)
returns table (
  id           uuid,
  content      text,
  locator      jsonb,
  source_title text,
  source_url   text,
  similarity   double precision
)
language sql stable security invoker
as $$
  select c.id, c.content, c.locator,
         s.title as source_title,
         s.url as source_url,
         1 - (c.embedding <=> query_embedding) as similarity
  from chunks c
  join sources s on s.id = c.source_id
  where c.user_id = match_user_id
  order by c.embedding <=> query_embedding
  limit match_count;
$$;

-- Later changes live in db/migrations/, numbered in the order to run them.
