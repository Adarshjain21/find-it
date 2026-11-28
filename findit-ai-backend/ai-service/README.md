# FindIt AI – Inference service

Internal FastAPI service used by the NestJS backend for:

| Endpoint | Purpose | Phase it becomes real |
|---|---|---|
| `POST /ai/extract` | LLM structured extraction (category, brand, color, location, date, intent) | 5 |
| `POST /ai/embed/text` | BGE-M3 multilingual text embedding (1024-d) | 6 |
| `POST /ai/rerank` | BGE-reranker-v2-m3 cross-encoder reranking | 7 |
| `POST /ai/embed/image` | CLIP image embedding (512-d) | 9 |
| `GET /health/live`, `/health/ready`, `/info` | Public health + registry introspection | 1 (now) |

Phase 1 ships the service skeleton with all contracts defined (Pydantic models), auth (`X-Internal-Token`), lazy model registry, and health/info endpoints. AI endpoints return **501 Not Implemented** with the exact response shape documented so the NestJS orchestrator can be wired early.

## Local run

```bash
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Swagger UI: http://localhost:8000/docs
OpenAPI JSON: http://localhost:8000/openapi.json

## Security

- Every `/ai/*` endpoint requires the `X-Internal-Token` header matching `AI_INTERNAL_TOKEN`.
- The service **must not** be exposed to the public internet. In docker-compose we keep it on the internal network and do not publish its port.
- No model downloads happen at import time. Models are loaded on first use.

## Tests

```bash
pytest
```
