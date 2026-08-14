# Ilé-ìmọ̀

A RAG-based search tool that answers questions about your own material and links you to exactly where the answer came from.

Connect a GitHub repository, ask a question in plain English, and get a conversational answer with citations that drop you at the specific file and line range on GitHub.

---

## Why

Material gets scattered. Across repos, drives, recordings, chat threads. Finding one answer means remembering which platform it's on, then hunting through it.

Ilé-ìmọ̀ indexes what you connect, searches it by meaning rather than keyword, and answers with a link back to the source. The model is never allowed to generate the link itself — citations are built from stored position data, so they're always real.

## How it works

1. **Connect** a source via OAuth
2. **Index** — files are fetched, split into chunks, and each chunk is embedded and stored alongside a `locator` recording exactly where it came from
3. **Ask** — your question is embedded with the same model, matched against your chunks by cosine similarity, and the top results are passed to the LLM as context
4. **Answer** — returned conversationally, with citation chips linking to the exact lines

## Stack

| Layer | Choice |
|---|---|
| Frontend | React + Vite, Tailwind, Framer Motion |
| Backend | Node + Express |
| Database | Supabase (Postgres) with `pgvector` |
| Auth | Supabase Auth (magic link) + Row Level Security |
| Embeddings | Gemini `gemini-embedding-001`, 768 dimensions, normalized |
| Generation | Gemini Flash |

## Data model

| Table | Purpose |
|---|---|
| `sources` | One row per connected item — a repo, a folder, a recording |
| `chunks` | One row per piece of text, with its embedding and `locator` |
| `connections` | One row per linked service, holding that user's access token |

`locator` is a `jsonb` column holding whatever each provider needs to point at an exact spot. For GitHub that's `{file_path, branch, start_line, end_line}`. For Zoom it would be a timestamp; for Slack, a message ID.

This has to be captured at ingestion. Once a document is flattened into plain text, the positional information is gone.

## Security

Every row carries a `user_id`, and Row Level Security policies mean Postgres itself refuses to return one user's data to another — regardless of what the application code does. Access tokens are stored per user and never reach the browser. The service role key lives only on the server.

## Running locally

**Prerequisites:** Node 18+, a Supabase project, a Google AI Studio key, and a GitHub OAuth App.

```bash
git clone https://github.com/Shaelle11/ile-imo.git
cd ile-imo

cd client && npm install
cd ../server && npm install
```

Copy `server/.env.example` to `server/.env` and fill it in:

```
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_CALLBACK_URL=https://ile-imo-9xf8.vercel.app/api/github/callback
CLIENT_URL=https://ile-imo.vercel.app/
PORT=3000
```

And `client/.env`:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_API_URL=https://ile-imo-9xf8.vercel.app/
```

Run the schema in `db/schema.sql` against your Supabase project, enable the `vector` extension, then:

```bash
# terminal one
cd server && npm run dev

# terminal two
cd client && npm run dev
```

## Project structure

```
client/
  src/
    components/    UI components and animations
    pages/         Home, Auth, Showcase, Dashboard, Settings
    hooks/         useSession, useTypewriter
    lib/           Supabase client
server/
  routes/          github, ingest, chat
  lib/             retrieve, embed, chunker, buildLink, loaders
```

## Status

**Working:** GitHub OAuth, repository indexing, semantic search across all indexed sources, cited answers with deep links, per-user data isolation.

**Not yet:** Google Drive, Slack and Zoom connectors. Ingestion currently runs synchronously inside the request, which is fine locally but needs to become a background job before deployment. No conversation history — each question is independent.

## Documentation
https://medium.com/@Youtenstudio/the-challenge-c7ab96e5d1da?sharedUserId=Youtenstudio

we are LIVE! https://ile-imo.vercel.app/