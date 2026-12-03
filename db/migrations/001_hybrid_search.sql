-- Hybrid search: keyword matching alongside meaning-based matching.
--
-- Semantic search alone misses exact terms (function names, error messages, lease or
-- course codes, people's names). This adds a full-text index on chunks and a search
-- function that runs both searches and merges them with reciprocal rank fusion.
--
-- Safe to run on the live project: adds a column, an index and a new function.
-- match_chunks is untouched, and the server falls back to it until this has run.

alter table public.chunks
  add column if not exists fts tsvector
  generated always as (to_tsvector('english', coalesce(content, ''))) stored;

create index if not exists chunks_fts on public.chunks using gin (fts);

create or replace function public.match_chunks_hybrid(
  query_embedding vector,
  query_text      text,
  match_user_id   uuid,
  match_count     integer default 8,
  rrf_k           integer default 60
)
returns table (
  id           uuid,
  content      text,
  locator      jsonb,
  source_title text,
  source_url   text,
  similarity   double precision,
  score        double precision
)
language sql stable security invoker
as $$
  with
  -- Any query word may match (OR), so natural questions still find keyword hits.
  q as (
    select nullif(replace(websearch_to_tsquery('english', query_text)::text, '&', '|'), '')::tsquery as tsq
  ),
  semantic as (
    select c.id, row_number() over (order by c.embedding <=> query_embedding) as rank
    from chunks c
    where c.user_id = match_user_id
    order by c.embedding <=> query_embedding
    limit match_count * 4
  ),
  keyword as (
    select c.id, row_number() over (order by ts_rank_cd(c.fts, q.tsq) desc) as rank
    from chunks c, q
    where q.tsq is not null and c.user_id = match_user_id and c.fts @@ q.tsq
    order by ts_rank_cd(c.fts, q.tsq) desc
    limit match_count * 4
  ),
  fused as (
    select coalesce(s.id, k.id) as id,
           coalesce(1.0 / (rrf_k + s.rank), 0) + coalesce(1.0 / (rrf_k + k.rank), 0) as score
    from semantic s
    full outer join keyword k on k.id = s.id
  )
  select c.id, c.content, c.locator,
         src.title as source_title,
         src.url as source_url,
         1 - (c.embedding <=> query_embedding) as similarity,
         f.score
  from fused f
  join chunks c on c.id = f.id
  join sources src on src.id = c.source_id
  order by f.score desc
  limit match_count;
$$;
