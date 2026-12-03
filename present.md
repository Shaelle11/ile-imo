# Ilé-ìmọ̀ — Stakeholder Presentation Content

> Source outline for a slide deck. Each `##` is one slide: a title, a short spoken framing line, and bullet content. Copy sections into your slide tool of choice (Marp, Slidev, Google Slides, PowerPoint via Markdown import all work with this structure). Trim bullets per slide to taste — this doc intentionally carries more detail than any single slide should show, so you can pull what's relevant live.

---

## 1. Title

**Ilé-ìmọ̀**
*Ask your own material anything — get answers grounded in your own sources, with real citations.*

Presented by: [Your name] · [Date]

---

## 2. The Problem

*Framing line: "Search tools find keywords. People need answers — and they need to trust where those answers came from."*

- Knowledge lives scattered across repos, drives, docs, tickets, and recordings — finding the right paragraph is slow.
- Generic AI chat answers confidently but can't be trusted with *your* private material, and often fabricates sources.
- Existing "chat with your docs" tools frequently hallucinate citations — a link that looks real but points nowhere.

---

## 3. The Solution, In One Line

**Ilé-ìmọ̀ turns a connected source into a searchable, citable knowledge base — then lets you ask it questions in plain language and get answers with links back to the exact file and line the answer came from.**

Three things make this different from "just another ChatGPT wrapper":

1. **Citations are computed, not generated.** The link shown to a user is rebuilt deterministically from stored position data — the model never invents a source.
2. **Answers are scoped to what you connected.** No mixing your data with anyone else's, and no reaching outside your indexed material.
3. **Retrieval is semantic, not keyword.** Questions are matched by meaning against your content, not exact-string search.

---

## 4. How It Works (Pipeline)

*Framing line: "Every answer traces back through four deterministic steps — nothing in between is left to chance."*

```
Connect source → Ingest & chunk → Embed & store → Ask a question → Retrieve + cite + answer
```

1. **Connect** — user authorizes a source (today: GitHub via OAuth).
2. **Ingest** — files are pulled, filtered to readable content, and split into overlapping text chunks that preserve their original position (file path, line range).
3. **Embed** — each chunk is converted to a semantic vector (Google Gemini embeddings) and stored alongside its position metadata.
4. **Ask** — a user's question is embedded the same way and matched against their own stored chunks by similarity — never another user's data.
5. **Answer** — the top-matching chunks are handed to the LLM as grounding context; the model must answer only from what's provided.
6. **Cite** — the link shown to the user is rebuilt directly from the stored position data, not from anything the model said — so a citation is either real or the answer has none.

---

## 5. Architecture Overview

*Framing line: "Modern, modular, and cloud-native — every piece is a managed service, so the team ships product instead of infrastructure."*

| Layer | Technology | Why |
|---|---|---|
| Frontend | React + Vite, Tailwind | Fast iteration, modern DX |
| Backend | Node.js / Express | Simple, well-understood serverless-compatible API layer |
| Database | Postgres (Supabase) + `pgvector` | Relational data and semantic vector search in one system — no separate vector DB to operate |
| Auth | Supabase Auth | Managed session handling, row-level security baked into the DB layer |
| Embeddings & LLM | Google Gemini | Semantic search + answer generation |
| Hosting | Vercel (frontend + backend) | Zero-ops deployment, scales automatically with traffic |

**Security by design:** every row of user data is scoped by row-level security policies at the database layer — retrieval queries are constrained to the requesting user's own content by the database itself, not just by application logic.

---

## 6. What's Live Today

- End-to-end working product: connect GitHub → auto-index recent repositories → ask questions → get cited answers.
- Deterministic citation system fully implemented and working.
- Per-user data isolation enforced at the database level.
- Deployed and publicly reachable (Vercel).
- Onboarding UX for the empty state ("connect a source to get started") shipped.

This is a **working, deployed MVP** — the core hard problem (trustworthy, cited RAG) is solved. What's left is breadth (more sources), depth (auth options), and production hardening (scale, reliability).

---

## 7. Honest Assessment — Where It Stands

*Framing line: "Being direct about where the system is early lets us be precise about what we're investing in next."*

**Authentication**
- Sign-in currently works via **magic-link email** — no password to remember, but no self-serve "create an account with email + password" flow yet, and the client-side route guard that should block unauthenticated access to the app isn't fully wired up yet (the server still correctly rejects unauthenticated API calls).

**Data ingestion**
- Only **one source is supported today: GitHub**, and it's built as a one-off — its file-loading, chunking-orchestration, and “where did this citation come from” logic are all written specifically for GitHub rather than through a shared interface.
- Practically: adding Google Drive, Classroom, or Jira today would mean writing a near-duplicate of the GitHub pipeline for each one, rather than plugging a new source into a common framework.
- Ingestion also currently runs inline during the request rather than in the background — fine at today's scale, but it will need to move off the request path before larger sources are indexed reliably.

**Operational maturity**
- No automated test suite or CI checks yet — changes are verified manually before deploy.
- No background job/queue system — indexing is synchronous today.

None of these are structural blockers — they're the expected next layer of investment for a product that has already proven its hardest technical bet (grounded, cited retrieval) works.

---

## 8. Roadmap Priority 1 — Standard Authentication

*Framing line: "Make signing up as familiar as any other product, while keeping what already works."*

**What changes:**
- Add standard **email + password sign-up and sign-in**, alongside the existing magic-link option (not a replacement — a broader front door).
- Finish wiring client-side route protection so the UI itself, not just the API, enforces "must be signed in."
- Add password reset / account recovery flows that come standard with this pattern.

**Why it matters:** magic-link-only onboarding is an unfamiliar first impression for most users and adds friction (leaving the app to check email) exactly at the moment we want frictionless adoption.

---

## 9. Roadmap Priority 2 — A Universal Ingestion Framework

*Framing line: "Instead of building N one-off integrations, build the pipeline once and plug in each new source."*

**What changes:**
- Extract a **standard "connector" interface** — every source (GitHub, Google Drive, Google Classroom, Jira, Slack, etc.) implements the same three operations: *authorize*, *list content*, *fetch content*.
- Chunking, embedding, storage, retrieval, and citation logic already work generically today — they don't change per source. Only the connector layer needs to be generalized.
- Each new source becomes an incremental addition (a new connector module) instead of a parallel rebuild of the ingestion pipeline.

**Target source list (in likely priority order):**

| Source | Use case unlocked |
|---|---|
| Google Drive | Docs, slides, sheets — the most requested "my other stuff" source |
| Google Classroom | Coursework and materials for the student/researcher use case |
| Jira | Engineering/product teams querying their own tickets and specs |
| Slack (stretch) | Searchable team conversation history |

**Why it matters:** this is the single highest-leverage engineering investment on the roadmap — it turns "add a source" from a multi-week custom build into a bounded, repeatable unit of work, and is what makes the product's value proposition ("ask *anything you have*, not just your GitHub repos") actually true.

---

## 10. Roadmap Priority 3 — Production Hardening

*Framing line: "The parts that don't show up in a demo but decide whether this holds up at scale."*

- Move ingestion off the synchronous request path onto a background job/queue, so large sources don't time out and users get progress feedback instead of a stalled screen.
- Batch embedding calls instead of one-at-a-time, improving ingestion speed and reducing API cost/quota pressure.
- Add automated tests and CI checks ahead of every deploy.
- Add monitoring/alerting so failures are caught before a user reports them.
- Formalize secrets/environment configuration handling as the connector count (and therefore the number of API keys/tokens in play) grows.

---

## 11. Roadmap at a Glance

| Phase | Focus | Outcome |
|---|---|---|
| Now | GitHub-only MVP | Proven core: cited, grounded, per-user-isolated Q&A |
| Next | Standard auth + connector framework | Familiar onboarding; any source pluggable in days, not weeks |
| Then | Drive, Classroom, Jira connectors | Product promise ("ask anything you have") fully realized |
| Ongoing | Background jobs, tests, CI, monitoring | Reliable at scale, safe to iterate on quickly |

---

## 12. The Ask

*Framing line: tailor this to the actual conversation — resourcing, timeline, or a decision needed.*

- [ ] Confirm source priority order for the connector framework (Drive vs. Classroom vs. Jira first)
- [ ] Sign off on standard auth as the default sign-up path going forward
- [ ] Align on timeline/resourcing for the production-hardening track

---

## 13. Closing

**What exists today already answers the hard question: can citations be trusted?** Yes — by construction, not by hope.

**What's next is breadth and polish**, not re-invention: a familiar sign-up flow, a source-agnostic ingestion framework, and the operational maturity to scale it — the exact things this roadmap covers.
