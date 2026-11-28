# FindIt AI – Backend

Intelligent multimodal lost-and-found platform. This repository contains:

- **NestJS API** (`src/`) – primary backend; owns all business logic, auth, persistence, orchestration.
- **Python FastAPI AI service** (`ai-service/`) – internal inference service for LLM extraction, embeddings, reranking, image understanding.
- **PostgreSQL** with `pgvector` and `PostGIS` extensions – data + semantic + geospatial storage.
- **Redis + BullMQ** – background job processing.

The frontend lives in a separate repository (`findit-ai-frontend`) and talks only to the NestJS API.

## Architecture overview

```
Next.js frontend
      │  REST / WebSocket
      ▼
NestJS API  ───────────────┐
      │ Prisma             │ internal HTTP (token-auth)
      ▼                    ▼
Postgres (pgvector,  Python FastAPI
 PostGIS)             (BGE-M3, CLIP, reranker, LLM)
      ▲
      │  BullMQ
Redis
```

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full design.

## Prerequisites

- Node.js **>= 20.11**
- pnpm **>= 9** (or npm 10)
- Docker **>= 24** + Docker Compose v2
- Python **>= 3.11** (only if running the AI service outside Docker)

## Quick start

```bash
# 1. Clone + configure
cp .env.example .env
cp ai-service/.env.example ai-service/.env

# 2. Start infrastructure (Postgres w/ pgvector+PostGIS, Redis)
docker compose up -d postgres redis

# 3. Install Node dependencies
pnpm install

# 4. Run migrations + seed
pnpm prisma:generate
pnpm prisma:migrate
pnpm prisma:seed

# 5. Start API (dev)
pnpm start:dev

# 6. (Separate terminal) Start AI service
cd ai-service
python -m venv .venv && source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

API will be available at `http://localhost:3000/api/v1`.
Swagger UI: `http://localhost:3000/api/v1/docs`.

## Running everything in Docker

```bash
docker compose up -d
```

> The AI service image does **not** download models during build. Models are downloaded on first use into a persistent volume. Pre-warm them with:
> ```bash
> docker compose exec ai-service python -m app.scripts.prewarm_models
> ```

## Scripts

| Command | What it does |
|---|---|
| `pnpm start:dev` | NestJS in watch mode |
| `pnpm build` | Compile NestJS to `dist/` |
| `pnpm start:prod` | Run compiled build |
| `pnpm lint` | ESLint + Prettier |
| `pnpm test` | Unit tests |
| `pnpm test:e2e` | End-to-end API tests |
| `pnpm prisma:generate` | Generate Prisma client |
| `pnpm prisma:migrate` | Apply/create migrations |
| `pnpm prisma:seed` | Seed demo data |
| `pnpm prisma:studio` | Open Prisma Studio |

## Implementation phases

This project is implemented in 12 controlled phases (see `docs/ARCHITECTURE.md` §"Implementation plan"). Phase 1 — repository structure, infrastructure, database design — is in place.

## Security

Read [`docs/SECURITY.md`](docs/SECURITY.md) before deploying.

- Never commit real secrets. Keep `.env` out of git.
- Rotate `JWT_*_SECRET` and `AI_SERVICE_INTERNAL_TOKEN` per environment.
- The AI service must **only** be reachable from the NestJS API (never from the public internet). Enforce via network policy / internal DNS.
