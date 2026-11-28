# FindIt AI

Intelligent multimodal lost-and-found platform. Two **independent** repositories:

| Folder | Role | Status |
|---|---|---|
| [`findit-ai-backend/`](./findit-ai-backend/) | NestJS API + Python FastAPI AI service + Postgres schema + Docker infra | **Phases 1–12 complete** |
| [`findit-ai-frontend/`](./findit-ai-frontend/) | Next.js 14 (App Router), shadcn/ui, Zustand, TanStack Query | **Phases 1–12 complete** |

## What the backend ships

- **NestJS modular monolith** – auth (argon2id + rotating refresh tokens with family revocation), users, campuses, campus locations, categories, items, lost/found reports, item images, claims (with private evidence + handover), notifications (persistent + Socket.IO real-time), admin, analytics, audit logs, health.
- **Python FastAPI AI service** – BGE-M3 embeddings, BGE-reranker-v2-m3, CLIP ViT-B/32 (image + text), Qwen 2.5 via Ollama for structured LLM extraction. All endpoints token-gated for internal use only.
- **Postgres 16 + pgvector + PostGIS** – HNSW vector indexes, GIST geospatial indexes, trigram fuzzy-match fallback, partial-unique indexes for business rules.
- **BullMQ workers** – AI extraction, text embedding, image embedding, matching, notifications delivery; retries with exponential backoff.
- **Hybrid retrieval** – RRF fusion of vector + keyword, then cross-encoder rerank; graceful degradation at every stage if the AI service is unavailable.
- **Matching engine** – 6-factor composite (semantic, image, category, location via PostGIS distance, time decay, attribute overlap) with factor renormalisation when signals are missing; explainable per-match.
- **Evaluation** – 15-pair bilingual (en + hi) dataset + runner for P@5 / R@5 / MRR / F1 / latency. Smoke-level only.
- **Docs** – `ARCHITECTURE.md`, `SECURITY.md`, `DEPLOYMENT.md`, `TROUBLESHOOTING.md`, `FRONTEND_INTEGRATION.md`.

## Quick start

```bash
cd findit-ai-backend
cp .env.example .env
cp ai-service/.env.example ai-service/.env
docker compose up -d postgres redis
pnpm install
pnpm prisma:migrate deploy
pnpm prisma:seed
pnpm start:dev
# in another terminal:
cd ai-service && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Swagger: http://localhost:3000/api/v1/docs

## Next steps

The frontend is the next deliverable and should live in its own repository (`findit-ai-frontend`). Use `findit-ai-backend/docs/FRONTEND_INTEGRATION.md` and the live `/api/v1/docs-json` OpenAPI schema as the contract.
