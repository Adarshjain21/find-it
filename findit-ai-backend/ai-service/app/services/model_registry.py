"""Lazy model registry.

Models are expensive to load; this registry loads each model on first use and
exposes a small API that lets routers request them without paying the import
cost at process start.

Phase 1 ships only the registry + stubs. Phases 5-9 wire real inference.
"""
from __future__ import annotations

import threading
from dataclasses import dataclass
from typing import Any

from loguru import logger

from ..core.config import Settings, get_settings


@dataclass
class LoadedModel:
    name: str
    version: str
    device: str
    handle: Any  # concrete type varies per model family


class ModelRegistry:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._lock = threading.Lock()
        self._cache: dict[str, LoadedModel] = {}

    # --- Introspection (phase-1 compatible) ---
    def describe(self) -> dict[str, dict[str, Any]]:
        return {
            "embedding": {
                "model": self._settings.embedding_model,
                "dimension": self._settings.embedding_dim,
                "loaded": "embedding" in self._cache,
            },
            "reranker": {
                "model": self._settings.reranker_model,
                "loaded": "reranker" in self._cache,
            },
            "image": {
                "model": self._settings.image_model,
                "dimension": self._settings.image_embedding_dim,
                "loaded": "image" in self._cache,
            },
            "llm": {
                "provider": self._settings.llm_provider,
                "model": self._settings.llm_model,
                "loaded": "llm" in self._cache,
            },
        }

    # --- Loaders (stubbed in Phase 1; real impls in Phase 5-9) ---
    def get_embedding(self) -> LoadedModel:
        return self._get_or_load("embedding", self._load_embedding)

    def get_reranker(self) -> LoadedModel:
        return self._get_or_load("reranker", self._load_reranker)

    def get_image(self) -> LoadedModel:
        return self._get_or_load("image", self._load_image)

    def get_llm(self) -> LoadedModel:
        return self._get_or_load("llm", self._load_llm)

    # --- Internals ---
    def _get_or_load(self, key: str, loader):
        if key in self._cache:
            return self._cache[key]
        with self._lock:
            if key in self._cache:
                return self._cache[key]
            logger.info("Loading model: {}", key)
            self._cache[key] = loader()
            logger.info("Model loaded: {}", key)
            return self._cache[key]

    def _load_embedding(self) -> LoadedModel:
        # Phase 6 will replace this with SentenceTransformer(bge-m3) on the configured device.
        raise NotImplementedError(
            "Embedding model loading is wired in Phase 6 (BGE-M3 integration)."
        )

    def _load_reranker(self) -> LoadedModel:
        raise NotImplementedError("Reranker loading is wired in Phase 7.")

    def _load_image(self) -> LoadedModel:
        raise NotImplementedError("CLIP loading is wired in Phase 9.")

    def _load_llm(self) -> LoadedModel:
        raise NotImplementedError("LLM extraction client is wired in Phase 5.")


_registry: ModelRegistry | None = None


def get_registry() -> ModelRegistry:
    global _registry
    if _registry is None:
        _registry = ModelRegistry(get_settings())
    return _registry
