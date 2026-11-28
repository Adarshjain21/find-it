-- Enable required PostgreSQL extensions.
-- This migration MUST run before `prisma migrate dev` creates the schema that depends on `vector` and `geography` column types.
-- With `prisma migrate deploy`, migrations run in folder order.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
