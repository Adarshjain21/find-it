"""LLM structured extraction endpoint.

Primary path: Ollama (local Qwen2.5 instruct). On any LLM failure we return a
`degraded: true` response with a safe, empty extraction so the caller can
still proceed with the raw query.
"""
from __future__ import annotations

import time
from functools import lru_cache

from fastapi import APIRouter, Depends

from ..core.config import Settings, get_settings
from ..core.security import require_internal_token
from ..schemas.extract import ExtractedFields, ExtractRequest, ExtractResponse
from ..services.llm_client import DegradedError, OllamaLLMClient

router = APIRouter(prefix="/ai", tags=["ai"], dependencies=[Depends(require_internal_token)])


@lru_cache
def _client(_settings_token: str) -> OllamaLLMClient:  # noqa: ARG001 – token forces fresh client per settings swap
    return OllamaLLMClient(get_settings())


@router.post("/extract", response_model=ExtractResponse)
async def extract(payload: ExtractRequest, settings: Settings = Depends(get_settings)) -> ExtractResponse:
    tz = payload.timezone or settings.default_timezone
    client = _client(settings.ai_internal_token)

    started = time.time()
    try:
        result = await client.extract(payload.text, payload.reference_timestamp, tz)
        return ExtractResponse(
            original_query=payload.text,
            extracted=result.extracted,
            model_name=result.model_name,
            model_version=result.model_version,
            latency_ms=result.latency_ms,
            degraded=False,
        )
    except DegradedError as exc:
        latency_ms = int((time.time() - started) * 1000)
        # Safe empty extraction – caller can fall back to raw-query embedding.
        return ExtractResponse(
            original_query=payload.text,
            extracted=ExtractedFields(
                intent="unknown",
                category=None,
                item_type=None,
                brand=None,
                model=None,
                color=None,
                distinctive_features=[],
                location=None,
                date_iso=None,
                time_period=None,
                language="en" if payload.language == "auto" else payload.language,  # type: ignore[arg-type]
            ),
            model_name=f"ollama:{settings.llm_model}",
            model_version="degraded",
            latency_ms=latency_ms,
            degraded=True,
            degraded_reason=str(exc),
        )
