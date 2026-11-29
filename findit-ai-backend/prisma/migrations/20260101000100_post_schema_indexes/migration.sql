-- Supplemental indexes that Prisma cannot express:
-- * HNSW indexes on pgvector columns
-- * GIST indexes on PostGIS geography columns
-- * trigram indexes for fuzzy text search
-- * partial unique index to enforce "only one COMPLETED claim per found_report"
--
-- This migration MUST be applied AFTER Prisma has created the base tables.
-- When bootstrapping a fresh DB via `prisma migrate dev`, Prisma applies migrations in folder order
-- so the previous migration enabled extensions, the Prisma-generated migrations create tables,
-- and this file (timestamped after Prisma's `_init`) adds the indexes.
--
-- Safe to re-run; every statement is idempotent.

-- ---------- Vector indexes (HNSW; cosine distance) ----------
-- Fall back to ivfflat if hnsw is unavailable (pgvector < 0.5).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'item_embeddings_embedding_hnsw_idx') THEN
    BEGIN
      EXECUTE 'CREATE INDEX item_embeddings_embedding_hnsw_idx ON item_embeddings USING hnsw (embedding vector_cosine_ops)';
    EXCEPTION WHEN undefined_object OR feature_not_supported THEN
      EXECUTE 'CREATE INDEX item_embeddings_embedding_hnsw_idx ON item_embeddings USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100)';
    END;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'image_embeddings_embedding_hnsw_idx') THEN
    BEGIN
      EXECUTE 'CREATE INDEX image_embeddings_embedding_hnsw_idx ON image_embeddings USING hnsw (embedding vector_cosine_ops)';
    EXCEPTION WHEN undefined_object OR feature_not_supported THEN
      EXECUTE 'CREATE INDEX image_embeddings_embedding_hnsw_idx ON image_embeddings USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100)';
    END;
  END IF;
END $$;

-- ---------- Geography indexes (PostGIS GIST) ----------
CREATE INDEX IF NOT EXISTS colleges_bbox_gix               ON colleges USING GIST (bbox);
CREATE INDEX IF NOT EXISTS college_locations_geom_gix       ON college_locations USING GIST (geom);
CREATE INDEX IF NOT EXISTS lost_reports_last_seen_point_gix ON lost_reports USING GIST (last_seen_point);
CREATE INDEX IF NOT EXISTS found_reports_found_point_gix   ON found_reports USING GIST (found_point);

-- ---------- Trigram indexes for fuzzy keyword fallback ----------
CREATE INDEX IF NOT EXISTS items_title_trgm_idx           ON items USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS items_description_trgm_idx     ON items USING GIN (description gin_trgm_ops);
CREATE INDEX IF NOT EXISTS lost_reports_description_trgm_idx  ON lost_reports USING GIN (description gin_trgm_ops);
CREATE INDEX IF NOT EXISTS found_reports_description_trgm_idx ON found_reports USING GIN (description gin_trgm_ops);

-- ---------- Enforce "at most one COMPLETED claim per found_report" ----------
CREATE UNIQUE INDEX IF NOT EXISTS claims_one_completed_per_found
  ON claims (found_report_id)
  WHERE status = 'COMPLETED';

-- ---------- Active-report partial indexes (speed up match candidate pulls) ----------
CREATE INDEX IF NOT EXISTS lost_reports_active_idx  ON lost_reports (college_id, lost_at)  WHERE status = 'ACTIVE' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS found_reports_active_idx ON found_reports (college_id, found_at) WHERE status = 'ACTIVE' AND deleted_at IS NULL;
