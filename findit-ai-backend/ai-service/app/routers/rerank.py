"""Cross-encoder reranking endpoint (Phase 7)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from ..core.security import require_internal_token
from ..schemas.rerank import RerankedItem, RerankRequest, RerankResponse
from ..services.reranker_service import get_reranker_service

router = APIRouter(prefix="/ai", tags=["ai"], dependencies=[Depends(require_internal_token)])


@router.post("/rerank", response_model=RerankResponse)
async def rerank(payload: RerankRequest) -> RerankResponse:
    svc = get_reranker_service()
    try:
        result = svc.rerank(payload.query, [c.text for c in payload.candidates])
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Reranker failed: {exc}",
        ) from exc

    scored = [
        {"id": c.id, "raw_score": s}
        for c, s in zip(payload.candidates, result.scores, strict=True)
    ]
    scored.sort(key=lambda x: x["raw_score"], reverse=True)
    top = scored[: payload.top_k] if payload.top_k else scored

    return RerankResponse(
        results=[RerankedItem(id=x["id"], score=float(x["raw_score"]), rank=i + 1) for i, x in enumerate(top)],
        model_name=result.model_name,
        model_version=result.model_version,
        latency_ms=result.latency_ms,
    )
