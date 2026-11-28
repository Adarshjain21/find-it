"""Text-embedding service.

Primary: SentenceTransformer("BAAI/bge-m3") — multilingual (en + hi + 100 more).
Loading is lazy (via ModelRegistry) and thread-safe.
"""
from __future__ import annotations

import threading
import time
from dataclasses import dataclass
from typing import Any

from loguru import logger

from ..core.config import Settings, get_settings


@dataclass
class TextEmbeddingResult:
    embeddings: list[list[float]]
    model_name: str
    model_version: str
    dimension: int
    latency_ms: int


class TextEmbeddingService:
    def __init__(self, settings: Settings | None = None) -> None:
        self._settings = settings or get_settings()
        self._lock = threading.Lock()
        self._model: Any = None

    def _load(self) -> Any:
        from sentence_transformers import SentenceTransformer  # local import keeps boot light

        logger.info("Loading embedding model {} on {}", self._settings.embedding_model, self._settings.device)
        model = SentenceTransformer(
            self._settings.embedding_model,
            device=self._settings.device,
            cache_folder=self._settings.hf_home,
        )
        logger.info("Embedding model loaded")
        return model

    @property
    def model(self) -> Any:
        if self._model is None:
            with self._lock:
                if self._model is None:
                    self._model = self._load()
        return self._model

    def embed(self, texts: list[str], normalize: bool | None = None) -> TextEmbeddingResult:
        if not texts:
            raise ValueError("`texts` must not be empty.")
        norm = self._settings.embedding_normalize if normalize is None else normalize
        started = time.time()
        vectors = self.model.encode(
            texts,
            batch_size=min(32, len(texts)),
            normalize_embeddings=norm,
            convert_to_numpy=True,
            show_progress_bar=False,
        )
        emb_list = [v.tolist() for v in vectors]
        dim = len(emb_list[0]) if emb_list else self._settings.embedding_dim
        latency = int((time.time() - started) * 1000)
        return TextEmbeddingResult(
            embeddings=emb_list,
            model_name=self._settings.embedding_model,
            model_version="sentence-transformers",
            dimension=dim,
            latency_ms=latency,
        )


_svc: TextEmbeddingService | None = None


def get_text_embedding_service() -> TextEmbeddingService:
    global _svc
    if _svc is None:
        _svc = TextEmbeddingService()
    return _svc
