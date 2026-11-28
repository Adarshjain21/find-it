# Troubleshooting

## Prisma migrations fail with `type "vector" does not exist`

Postgres is missing the `vector` extension. Our Docker image bakes it in; for a managed Postgres, run `CREATE EXTENSION vector` against the database first (requires `rds_superuser` on AWS RDS, or the equivalent elsewhere). Our bootstrap migration `20260101000000_init_extensions` will create it when it has permission.

## HNSW index creation fails on older pgvector

pgvector 0.5.0+ is required for HNSW. Older installs will fall back to IVFFlat (see `20260101000100_post_schema_indexes/migration.sql`). If you're stuck on an older Postgres, this fallback kicks in automatically.

## `argon2` native binding fails on install

The API Dockerfile installs build-essential before `pnpm install` to allow argon2 to compile. If you install locally and see `cannot find module '../build/Release/argon2.node'`, you need:

- macOS: `xcode-select --install`
- Debian / Ubuntu: `sudo apt install build-essential python3`
- Windows: `npm install --global --production windows-build-tools` (older) or install Visual Studio Build Tools 2022.

## `AI_SERVICE_INTERNAL_TOKEN` mismatch → 401 on every AI call

The API and the Python service each read their own copy of the token. Make sure:
- `AI_SERVICE_INTERNAL_TOKEN` (API `.env`) ==
- `AI_INTERNAL_TOKEN` (AI service `.env`)

Rotate both together.

## `ollama_unreachable` degraded extraction

The AI service couldn't reach Ollama. The endpoint still returns 200 with `degraded: true` and empty extraction so search / reporting keep working. To fix:
- Install Ollama (https://ollama.com), then `ollama pull qwen2.5:3b-instruct`.
- If running in Docker, point `OLLAMA_URL` at the host (`http://host.docker.internal:11434`) or run Ollama inside the same compose stack.

## First `/ai/search` call takes 10+ seconds

Models are lazy-loaded. The first request after boot downloads weights into the HF cache and loads them into memory. Pre-warm with the request in `DEPLOYMENT.md`.

## Postgres container boots but migrations fail with `permission denied for schema public`

Postgres 15+ restricts the `public` schema to the DB owner. Either run migrations as the owner, or grant `USAGE, CREATE` on `public` to the runtime user explicitly:

```sql
GRANT USAGE, CREATE ON SCHEMA public TO findit;
```

## Large uploads 413

Nginx / proxy default 1 MB body limits. Raise to match `MAX_UPLOAD_SIZE_BYTES` on the proxy as well.

## `Error: Requires role: ADMIN` on a seemingly-admin user

Check the JWT. Role is captured at login time; if you updated the user's role via `/admin/users/:id/role`, they must log out and in again to pick up the new role in their access token.

## Found reports disappear after status changes

By design: `status = CLOSED` or `deleted_at IS NOT NULL` excludes them from the active indexes used by matching and search. Use the admin `/admin/reports/:id/moderate` with `REOPEN` to restore.

## WebSocket connection rejected (401)

`/notifications` namespace requires a valid access token on the handshake. Pass it as `auth.token` in the Socket.IO client, not as a URL query parameter.
