# Prisma

## Layout

- `schema.prisma` – data model.
- `migrations/20260101000000_init_extensions/` – manual pre-migration that enables `pgcrypto`, `postgis`, `vector`, `pg_trgm`.
- `migrations/20260101000100_post_schema_indexes/` – supplemental indexes (HNSW on vectors, GIST on geography, trigram, partial uniques).
- Prisma-generated migration folders will be interleaved by timestamp when you first run `pnpm prisma:migrate`.

## First-time setup on a fresh DB

```bash
pnpm prisma:generate
pnpm prisma:migrate deploy    # applies: 20260101000000_init_extensions, then the Prisma-generated _init, then 20260101000100_post_schema_indexes
pnpm prisma:seed
```

Alternatively, in dev:

```bash
pnpm prisma:migrate dev --name init
```

Prisma will generate the schema migration between the two manual migrations provided here (folder timestamps keep them ordered).

## Why `Unsupported(...)` columns?

Prisma has no native `vector` or `geography` types. We declare them as `Unsupported("vector(1024)")` / `Unsupported("geography(Point, 4326)")` so Prisma generates the correct `CREATE TABLE` statements, but **cannot** read/write them through the client directly. Those columns are handled via `$queryRaw` in the backend services.

## Do not destroy data

These scripts intentionally do **not** include a `db reset` command. `prisma migrate reset` would drop the database; production scripts here are deploy-only. If you need to wipe a local dev DB, do so explicitly and consciously.
