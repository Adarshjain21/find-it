# FindIt AI – Architecture

## 1. System goals

Build an AI-augmented lost-and-found platform that lets users:

- Report lost / found items with text + images.
- Search by natural language (English + Hindi) and by image.
- Automatically discover semantic + visual + geospatial + temporal matches.
- Submit evidence-based ownership claims and coordinate handovers.
- Operate per-campus, with admin moderation and analytics.

The system must be auditable, privacy-aware, and avoid treating an AI match score as proof of ownership.

## 2. High-level components

```
┌────────────────────────┐
│   Next.js Frontend     │
└───────────┬────────────┘
            │ REST /api/v1 + WebSocket (Socket.IO)
┌───────────▼────────────┐           ┌──────────────────────┐
│     NestJS API         │ Prisma ─► │ Postgres             │
│  - Auth, users         │           │  + pgvector          │
│  - Reports, claims     │           │  + PostGIS           │
│  - Orchestration       │           └──────────────────────┘
│  - BullMQ workers      │ redis ──► ┌──────────────────────┐
│  - WebSocket gateway   │           │ Redis (queues, cache)│
└──────┬───────┬─────────┘           └──────────────────────┘
       │       │ HTTP (internal token)
       │       ▼
       │  ┌───────────────────────────┐
       │  │ Python AI service (FastAPI)│
       │  │  - BGE-M3 embeddings       │
       │  │  - BGE reranker v2 m3      │
       │  │  - CLIP image embeddings   │
       │  │  - Qwen2.5 via Ollama/HF   │
       │  │  - PaddleOCR (optional)    │
       │  └───────────────────────────┘
```

The NestJS API is the single source of truth. The AI service is stateless: it accepts text/image inputs and returns structured outputs. It **never** writes to the application database; it may read a small number of embedding model identifiers and nothing else.

## 3. Repositories

| Repo | Purpose |
|------|---------|
| `findit-ai-backend` | NestJS + Python AI service + DB migrations + docker-compose (this repo) |
| `findit-ai-frontend` | Next.js 14 (App Router) + shadcn/ui + Zustand + TanStack Query |

Deployed independently. API contract (OpenAPI) is published from the backend for the frontend to consume.

## 4. Backend module map (NestJS modular monolith)

Each domain is a self-contained module with `controllers/`, `services/`, `dto/`, `entities-or-types/`, `guards/`, `policies/`, `tests/`.

```
src/modules/
  auth/                 JWT access+refresh, argon2id, token rotation
  users/                Profiles, roles, preferences
  campuses/             Multi-tenant campus boundaries
  campus-locations/     Named points of interest; PostGIS geometry
  categories/           Hierarchical item taxonomy
  items/                Canonical item records referenced by reports
  item-images/          Image metadata + storage pointers
  lost-reports/         Lost-item workflow
  found-reports/        Found-item workflow (+ security-deposited intake)
  ai-search/            Natural-language / image / hybrid search
  ai-matching/          Lost⇄Found scoring + explainability
  ai-processing/        BullMQ orchestration: embed, extract, image, match, OCR
  claims/               Submission, review, approval, handover
  notifications/        Persistent + real-time (Socket.IO)
  admin/                Moderation, overrides, user management
  analytics/            Aggregates, metrics, dashboards
  audit-logs/           Immutable admin/security event log
  health/               Liveness/readiness, DB + AI + Redis checks
```

Cross-cutting (`src/common/`): logging, request-id, validation pipes, global exception filter, role & ownership guards, response transformer.

## 5. Database design

### 5.1 Core entities

| Entity | Notes |
|---|---|
| `users` | email unique, `password_hash`, `role`, `is_active`, `locked_until` |
| `user_profiles` | 1-1 with user, phone, display name, campus affiliation |
| `refresh_tokens` | hashed; rotating; revocation list |
| `campuses` | name, slug, contact, default timezone, bbox (PostGIS) |
| `campus_locations` | named POIs; `geom geography(Point,4326)` |
| `item_categories` | hierarchical (`parent_id` self-ref), slug, icon |
| `items` | canonical item (ties lost/found/claim), `category_id`, attributes jsonb |
| `item_images` | item/report scoped; moderation flags |
| `lost_reports` | `user_id`, `item_id`, `campus_id`, `last_seen_location_id`, `last_seen_point geography`, `lost_at`, `status` |
| `found_reports` | `user_id`, `item_id`, `campus_id`, `found_location_id`, `found_point geography`, `found_at`, `custody`, `security_deposit_id?`, `status` |
| `item_embeddings` | `source_type` (lost/found/item), `source_id`, `model`, `model_version`, `embedding vector(1024)` |
| `image_embeddings` | `image_id`, `model`, `embedding vector(512)` |
| `ai_extractions` | input hash, extracted jsonb, raw LLM output, model+version, created_at |
| `match_candidates` | `lost_report_id`, `found_report_id`, `score`, `factor_scores jsonb`, `explanation`, `algorithm_version`, unique(lost, found) |
| `match_feedback` | user/admin marks correct / incorrect + comment |
| `claims` | `found_report_id`, `claimant_id`, `status` enum |
| `claim_verifications` | private evidence; encrypted at rest; admin-only access |
| `handover_records` | witnessed by admin; timestamp, location, signature image |
| `notifications` | `user_id`, type, payload jsonb, `read_at`, `delivered_channels` |
| `search_logs` | `user_id?`, query, language, extracted jsonb, result_count, latency_ms |
| `admin_actions` | admin, action, target, rationale, before/after jsonb |
| `audit_logs` | append-only; actor, event, context, ip, request_id |

### 5.2 Vector columns

`pgvector` provides the `vector(n)` type. We define:

- `item_embeddings.embedding vector(1024)` – BGE-M3 output (configurable).
- `image_embeddings.embedding vector(512)` – CLIP ViT-B/32 (configurable).

Indexes use HNSW (`CREATE INDEX ... USING hnsw (embedding vector_cosine_ops)`), applied via a raw-SQL migration that follows the Prisma migrate.

### 5.3 Geospatial columns

`PostGIS geography(Point, 4326)` for:

- `campuses.bbox` (polygon)
- `campus_locations.geom` (point)
- `lost_reports.last_seen_point` (point)
- `found_reports.found_point` (point)

Distance queries use `ST_DWithin(a::geography, b::geography, meters)`.

### 5.4 Enums

`Role` = ADMIN | MODERATOR | SECURITY | USER
`ReportStatus` = DRAFT | ACTIVE | MATCHED | CLAIMED | RETURNED | CLOSED | EXPIRED
`Custody` = KEEPER_HAS_IT | DEPOSITED_WITH_SECURITY | HANDED_OVER
`ClaimStatus` = PENDING | UNDER_REVIEW | APPROVED | REJECTED | CANCELLED | COMPLETED
`NotificationType` = MATCH_FOUND | STRONG_MATCH | CLAIM_APPROVED | CLAIM_REJECTED | HANDOVER_COMPLETED | ADMIN_ANNOUNCEMENT
`Language` = en | hi
`MatchAlgorithmVersion` = string, e.g. `1.0.0`

### 5.5 Soft deletion

`deleted_at timestamptz` on all user-authored content (`lost_reports`, `found_reports`, `items`, `item_images`, `claims`, `notifications`). Partial indexes exclude soft-deleted rows.

## 6. AI pipeline

### 6.1 Natural-language search

```
Query
 ├─> language detect
 ├─> LLM extract (Qwen2.5)       -> {category, brand, color, loc, date, ...}
 ├─> text embed (BGE-M3)         -> query vector
 │
 ├─> SQL pre-filter (campus, status, date, category) → candidate IDs
 ├─> pgvector cosine search      → top-K (e.g. 50)
 ├─> optional keyword / FTS      → union K'
 ├─> dedupe
 ├─> reranker (BGE reranker v2)  → top-N (e.g. 20)
 └─> response (ranked items + extracted filters + per-item explanation)
```

Fallback matrix:

| Failure | Behaviour |
|---|---|
| LLM extraction fails | Skip filter extraction, continue with raw-query embedding + keyword |
| Embedding fails | Fall back to Postgres full-text search |
| Reranker fails | Return vector-sorted results, log degraded mode |
| AI service unreachable | Return keyword-only search with explicit warning |

### 6.2 Automatic matching

Trigger: creation / update of `lost_report` or `found_report`.

A BullMQ job:

1. Loads the triggering report + opposite-side active reports in same campus (timeboxed window).
2. For each candidate, computes factor scores:
   - **S** semantic similarity (embedding cosine)
   - **I** image similarity (best pair cosine, or 0 if either side has no image)
   - **C** category similarity (exact / sibling / ancestor)
   - **L** location proximity via `ST_Distance` → bucketed to 0–1
   - **T** time proximity (|Δ days|, decay)
   - **A** attribute overlap (brand/color/model)
3. Composite:
   `M = 0.30·S + 0.25·I + 0.15·C + 0.15·L + 0.10·T + 0.05·A`
   with **renormalisation** when any factor is unavailable (e.g. no image → redistribute 0.25 proportionally).
4. Scales to 0–100; applies configurable thresholds (`MATCH_THRESHOLD_*`).
5. Persists in `match_candidates` with factor breakdown + explanation + `algorithm_version`.
6. Emits notifications (`STRONG_MATCH` when ≥ 85, `MATCH_FOUND` when ≥ 65).

Match scores are **never** treated as ownership evidence; the UI and API responses state this explicitly.

### 6.3 Image understanding

- Image is stored in object storage (`storage/` locally); only metadata in DB.
- CLIP ViT-B/32 generates both image and text embeddings into the same space (512-d).
- Text-to-image and image-to-image similarity are cosine over `image_embeddings`.
- PaddleOCR (optional) extracts visible text; serial numbers and card numbers are **masked** before persistence and are never returned in public search.

## 7. Queues (BullMQ)

| Queue | Processor | Payload | Idempotency key |
|---|---|---|---|
| `ai.extract` | AIExtractionProcessor | `{ reportType, reportId }` | `extract:${type}:${id}:${modelVersion}` |
| `ai.embed.text` | TextEmbeddingProcessor | `{ sourceType, sourceId, text }` | `embed:text:${type}:${id}:${modelVersion}` |
| `ai.embed.image` | ImageEmbeddingProcessor | `{ imageId }` | `embed:image:${imageId}:${modelVersion}` |
| `ai.match` | MatchingProcessor | `{ reportType, reportId }` | `match:${type}:${id}:${algoVersion}` |
| `ai.dedupe` | DuplicateDetectionProcessor | `{ reportId }` | `dedupe:${id}` |
| `notifications.deliver` | NotificationProcessor | `{ notificationId, channels[] }` | `notify:${id}:${channel}` |
| `analytics.aggregate` | AnalyticsProcessor | `{ window }` | `analytics:${window}` |

Policies: exponential backoff (max 5 attempts), per-job timeout, moved to a dead-letter queue (`<name>.failed`) for manual recovery.

## 8. Security

- Argon2id password hashing with configurable params.
- Short-lived access JWTs (15m), rotating refresh tokens (14d) with hash + family revocation on reuse.
- Role-based + ownership-based guards. Admin endpoints also require audit-logged rationale on write.
- All inputs validated via `class-validator`. All responses wrapped in a consistent envelope.
- Rate limits per route (`@nestjs/throttler`): default 120 rpm, auth 10 rpm.
- File uploads: magic-byte + MIME + size validation; private evidence uploaded to a bucket NOT served by public URLs; only signed, short-lived URLs via admin endpoint.
- LLM output is never executed; all SQL goes through Prisma (parameterised) or well-reviewed raw SQL for vector/geo ops.
- AI service only reachable via internal token header; CORS disabled on AI service; bound to private network.
- CORS on NestJS restricted to `FRONTEND_URL`.

## 9. Observability

- Pino logger with request-id correlation.
- `/health/live`, `/health/ready` with checks for DB, Redis, AI service.
- Metrics (Prometheus-compatible) endpoint on NestJS.
- Audit log table for admin + security events; append-only.

## 10. Implementation plan (12 phases)

1. **Phase 1** – Repo, infra, schema. *(this phase)*
2. **Phase 2** – Auth + users + campuses + categories + core report CRUD.
3. **Phase 3** – Frontend foundation (auth + dashboard shell).
4. **Phase 4** – Lost/found reporting flows (FE + BE).
5. **Phase 5** – Python AI service: LLM extraction.
6. **Phase 6** – BGE-M3 embeddings + pgvector semantic search.
7. **Phase 7** – Hybrid retrieval + reranking.
8. **Phase 8** – Automatic matching engine.
9. **Phase 9** – CLIP image search + multimodal matching.
10. **Phase 10** – Claims, notifications, admin.
11. **Phase 11** – Testing, evaluation metrics, security hardening.
12. **Phase 12** – Deployment, docs, final integration.

Each phase ends with: migrations applied, build green, tests green, documented gaps.

## 11. Known future work

- Replace local object storage with S3-compatible provider.
- GPU-backed AI service variant.
- SMS / push-notification channels.
- Multilingual UI (beyond search).
- Fraud/abuse ML model for suspicious claim detection.
