"""Cross-encoder reranker using BAAI/bge-reranker-v2-m3."""
from __future__ import annotations

import threading
import time
from dataclasses import dataclass
from typing import Any

from loguru import logger

from ..core.config import Settings, get_settings


@dataclass
class RerankResult:
    scores: list[float]
    model_name: str
    model_version: str
    latency_ms: int


class RerankerService:
    def __init__(self, settings: Settings | None = None) -> None:
        self._settings = settings or get_settings()
        self._lock = threading.Lock()
        self._model: Any = None

    def _load(self) -> Any:
        from sentence_transformers import CrossEncoder  # local import

        logger.info("Loading reranker {} on {}", self._settings.reranker_model, self._settings.device)
        model = CrossEncoder(
            self._settings.reranker_model,
            device=self._settings.device,
            max_length=512,
        )
        logger.info("Reranker loaded")
        return model

    @property
    def model(self) -> Any:
        if self._model is None:
            with self._lock:
                if self._model is None:
                    self._model = self._load()
        return self._model

    def rerank(self, query: str, candidates: list[str]) -> RerankResult:
        if not candidates:
            return RerankResult(scores=[], model_name=self._settings.reranker_model, model_version="cross-encoder", latency_ms=0)
        pairs = [(query, c) for c in candidates]
        started = time.time()
        raw = self.model.predict(pairs, batch_size=min(16, len(pairs)), show_progress_bar=False)
        latency = int((time.time() - started) * 1000)
        return RerankResult(
            scores=[float(s) for s in raw],
            model_name=self._settings.reranker_model,
            model_version="cross-encoder",
            latency_ms=latency,
        )


_svc: RerankerService | None = None


def get_reranker_service() -> RerankerService:
    global _svc
    if _svc is None:
        _svc = RerankerService()
    return _svc
