-- Enable required extensions on first container boot.
-- Postgres Docker image runs *.sql in /docker-entrypoint-initdb.d once, on a fresh data dir.
-- Migrations also enable these; this script just makes `psql` sessions work before migrations run.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
