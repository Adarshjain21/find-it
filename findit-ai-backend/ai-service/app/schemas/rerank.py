"""Reranking contract."""
from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class RerankCandidate(BaseModel):
    id: str
    text: str
    metadata: dict | None = None


class RerankRequest(BaseModel):
    query: str = Field(..., min_length=1)
    candidates: list[RerankCandidate] = Field(..., min_length=1, max_length=200)
    top_k: int | None = Field(default=None, ge=1, le=200)


class RerankedItem(BaseModel):
    id: str
    score: float
    rank: int


class RerankResponse(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    results: list[RerankedItem]
    model_name: str
    model_version: str
    latency_ms: int
