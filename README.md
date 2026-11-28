# FindIt AI

Intelligent multimodal lost-and-found platform for campuses — natural-language and image search, cross-lingual retrieval, explainable match scoring, and private claim verification.

This is a **monorepo**. One `git clone` gets you everything.

```
find-it/
├── findit-ai-backend/      NestJS API + Python FastAPI AI service + Postgres schema + Docker infra
│   └── ai-service/         BGE-M3, CLIP, BGE reranker, Qwen 2.5 (Ollama) behind a tiny FastAPI
└── findit-ai-frontend/     Next.js 14 (App Router), Tailwind, TanStack Query, Zustand, shadcn-style primitives
```

## Stack at a glance

### Backend (`findit-ai-backend/`)

- **NestJS modular monolith** — auth (argon2id + rotating refresh tokens with family revocation), users, campuses, campus locations, categories, items, lost/found reports, item images, claims (private evidence + handover), notifications (persistent + Socket.IO), admin, analytics, audit logs, health.
- **Python FastAPI AI service** — BGE-M3 (text embeddings, en+hi), BGE-reranker-v2-m3 (cross-encoder), CLIP ViT-B/32 (image + text, shared space), Qwen 2.5 via Ollama for structured extraction. All endpoints token-gated for internal use only.
- **Postgres 16 + pgvector + PostGIS** — HNSW vector indexes, GIST geospatial indexes, pg_trgm fuzzy fallback, partial-unique indexes for business rules.
- **BullMQ workers** — AI extraction, text embedding, image embedding, matching, notifications delivery with exponential-backoff retries.
- **Hybrid retrieval** — RRF fusion of vector + keyword → cross-encoder rerank, with graceful degradation at every stage if the AI service is unreachable.
- **Matching engine** — 6-factor composite (semantic, image, category, location via PostGIS `ST_Distance`, time decay, attribute overlap) with factor renormalisation when signals are missing; explainable per-match.
- **Evaluation harness** — 15-pair bilingual (en + hi) smoke dataset + runner for P@5 / R@5 / MRR / F1 / latency.

### Frontend (`findit-ai-frontend/`)

- **Next.js 14 App Router** + React 18 + TypeScript
- **Tailwind** + hand-rolled shadcn/ui-style primitives on Radix
- **TanStack Query v5** for server state, **Zustand** (persist) for auth session
- **React Hook Form + Zod** for forms
- **Socket.IO client** for real-time notifications
- **Vitest** for unit tests
- Modern indigo→violet brand palette, Inter + JetBrains Mono, dark-mode-ready tokens

## Quick start (full stack)

Assumes Node ≥ 20.11, pnpm ≥ 9, Python 3.11, Docker, and Postgres 16 reachable (Docker or Neon).

```bash
git clone <this-repo> find-it
cd find-it

# ---------- 1. Backend ----------
cd findit-ai-backend
cp .env.example .env                    # fill in DATABASE_URL, JWT_SECRET, AI_SERVICE_INTERNAL_TOKEN
cp ai-service/.env.example ai-service/.env   # must share AI_INTERNAL_TOKEN with backend's AI_SERVICE_INTERNAL_TOKEN
docker compose up -d postgres redis     # local Postgres + Redis (skip if using Neon + external Redis)
pnpm install
pnpm prisma:generate
pnpm prisma:migrate                     # applies the three migrations in order
pnpm prisma:seed                        # demo campus, locations, categories, users
pnpm start:dev                          # http://localhost:3000, Swagger at /api/v1/docs

# ---------- 2. AI service (second terminal) ----------
cd findit-ai-backend/ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1            # Windows PowerShell
# source .venv/bin/activate             # macOS/Linux
pip install -r requirements.txt
python -m uvicorn app.main:app --reload # http://localhost:8000

# ---------- 3. Frontend (third terminal) ----------
cd findit-ai-frontend
cp .env.example .env.local
pnpm install
pnpm dev                                # http://localhost:3001
```

Open http://localhost:3001 and log in with one of the seeded accounts below.

### Ollama (for LLM extraction)

The structured-extraction path uses a local Ollama model. Pull it once:

```bash
ollama pull qwen2.5:3b-instruct
ollama serve                            # if not already running as a service
```

Without Ollama the backend still runs; the extraction worker simply returns `degraded: true` and search falls back to keyword + embeddings.

## Seeded demo accounts

Running `pnpm prisma:seed` creates one account per role (USER × 2, ADMIN, MODERATOR, SECURITY) tied to the demo campus.

- **Credentials live in `findit-ai-backend/prisma/seed.ts`** — review that file for the current emails and default password before first login.
- These are intended for local development only. Rotate the password (and remove or disable the seed accounts entirely) before deploying to any environment with real data.

## Ports

| Service | URL | What it is |
|---|---|---|
| NestJS backend | http://localhost:3000 | REST + Socket.IO (`/notifications` namespace) |
| Swagger docs | http://localhost:3000/api/v1/docs | OpenAPI UI |
| OpenAPI JSON | http://localhost:3000/api/v1/docs-json | Machine-readable contract |
| AI service | http://localhost:8000 | Token-gated internal endpoints |
| Frontend | http://localhost:3001 | Next.js dev server |
| Ollama | http://localhost:11434 | Local LLM runtime |

## Per-component docs

- `findit-ai-backend/docs/ARCHITECTURE.md`
- `findit-ai-backend/docs/SECURITY.md`
- `findit-ai-backend/docs/DEPLOYMENT.md`
- `findit-ai-backend/docs/TROUBLESHOOTING.md`
- `findit-ai-backend/docs/FRONTEND_INTEGRATION.md`
- `findit-ai-backend/README.md` — backend specifics
- `findit-ai-frontend/README.md` — frontend specifics

## Design principles

- **Match scores are suggestions, never certainties.** Every surface says so.
- **Private evidence stays private.** Claim verification files are streamed behind auth and never appear in list views.
- **Graceful degradation.** The AI service going down should slow the product, not break it: extract returns `degraded: true`, search falls back to keyword, matching uses a time-window fallback when embeddings are missing.
- **No fake AI output.** No hardcoded matches, no mocked embeddings, no placeholder LLM responses.

## License

UNLICENSED — intended for the MCA project and its reviewers.
