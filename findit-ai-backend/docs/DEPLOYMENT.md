# Deployment guide

This project ships as two deployable units:

1. **NestJS API** – node 20, container ~180 MB
2. **Python AI service** – python 3.11 + CLIP/BGE weights (~2.5 GB after first model download)

Postgres + Redis are standard managed services. Any S3-compatible object storage can replace the local disk driver (requires a small `StorageService` implementation). No AI vendor lock-in — all models are open-source and can run on CPU.

## Topology

```
       ┌────────────┐         ┌───────────┐
Users →│ Next.js FE │───────→ │ NestJS API│ ─────┐
       └────────────┘ HTTPS   │  (public) │      │ internal
                              └─────┬─────┘      ▼
                                    │ Prisma  ┌──────────────┐
                                    ▼         │ Postgres 16  │
                              ┌───────────┐   │ pgvector +   │
                              │ Python AI │◀──│ PostGIS      │
                              │ (private) │   └──────────────┘
                              └───────────┘        ▲
                                    ▲             │
                                    │ BullMQ      │
                                    ▼             │
                              ┌───────────┐       │
                              │  Redis    │───────┘
                              └───────────┘
```

> **The Python AI service must never be exposed to the public internet.** Bind it to a private network (same VPC / internal docker network) and gate every call with the `X-Internal-Token` header. The compose file deliberately uses `expose` (not `ports`) for this service.

## Env matrix (production)

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `APP_URL` | public API URL (HTTPS) |
| `CORS_ORIGINS` | your frontend domain(s), comma-separated |
| `DATABASE_URL` | pg://… with pgvector + PostGIS extensions available |
| `REDIS_HOST/PORT/PASSWORD` | managed Redis |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | 32+ byte random, rotated per env |
| `AI_SERVICE_URL` | internal URL of the Python service |
| `AI_SERVICE_INTERNAL_TOKEN` | 32+ byte random, rotated per env, matches AI service |
| `STORAGE_DRIVER` | `local` for small deployments, swap to `s3` later |
| `MATCH_ALGORITHM_VERSION` | bump when scoring logic changes |

## Deploy steps

1. Provision Postgres with `postgis` + `vector` extensions (our Docker image does this; for managed Postgres like RDS / Supabase, enable them explicitly).
2. Create a dedicated database user for migrations and a separate user with reduced privileges for runtime (recommended).
3. Point `DATABASE_URL` at the migrations user, then run `pnpm prisma:migrate deploy`.
4. (Optional) Swap `DATABASE_URL` to the runtime user before starting the API.
5. Push images:
   - `docker build -f docker/api.Dockerfile -t your-registry/findit-api:$SHA .`
   - `docker build -t your-registry/findit-ai:$SHA ai-service`
6. Deploy behind TLS + HSTS. Use a reverse proxy (Nginx / Caddy / API Gateway) and enforce HTTPS redirects.
7. Add a process supervisor for the AI service workers if you need CPU parallelism. Default is `uvicorn --workers 2`.
8. Pre-warm models on the AI service node to avoid first-request latency:
   ```bash
   curl -X POST $AI_URL/ai/embed/text \
        -H "X-Internal-Token: $AI_TOKEN" \
        -H "content-type: application/json" \
        -d '{"texts":["warm"]}'
   ```

## Scaling notes

- The API is stateless. Scale horizontally; sticky sessions are not required.
- BullMQ workers run in the API process. For high load, start additional API replicas with `--only-workers` (a trivial addition when needed) so queue processing scales independently.
- The AI service can be split per model (embedding / reranker / CLIP) when GPU budget allows; the backend's `AIServiceClient` already routes per-endpoint so each can be moved behind a different URL via env overrides.
- pgvector HNSW index supports ~1M vectors on commodity hardware. Above that, add a replica or shard by campus.

## Backups

- Nightly Postgres dumps (including pgvector + PostGIS extensions).
- Redis is a queue broker — queue job state is replaceable; do not rely on Redis for durability.
- Private claim evidence lives in object storage; snapshot it on the same cadence as Postgres.

## Model licensing (recap)

- BAAI/bge-m3 – MIT.
- BAAI/bge-reranker-v2-m3 – MIT.
- openai/clip or sentence-transformers/clip-ViT-B-32 – MIT / BSD.
- Qwen 2.5 Instruct – "Qwen License" (free for commercial use with attribution; verify terms before shipping).
- PaddleOCR (optional) – Apache-2.0.

Verify each model's current license before deploying to end users.
