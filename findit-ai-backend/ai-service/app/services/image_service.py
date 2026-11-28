"""CLIP image + text embeddings.

Uses sentence-transformers' CLIP wrapper (ViT-B/32 by default). Both text and
image inputs are projected into the same 512-d space, so cosine similarity over
`image_embeddings` works for image→image AND text→image search.
"""
from __future__ import annotations

import io
import threading
import time
from dataclasses import dataclass
from typing import Any

import httpx
from loguru import logger
from PIL import Image

from ..core.config import Settings, get_settings


@dataclass
class ImageEmbeddingResult:
    embeddings: list[list[float]]
    model_name: str
    model_version: str
    dimension: int
    latency_ms: int


class ImageEmbeddingService:
    def __init__(self, settings: Settings | None = None) -> None:
        self._settings = settings or get_settings()
        self._lock = threading.Lock()
        self._model: Any = None

    def _load(self) -> Any:
        from sentence_transformers import SentenceTransformer

        logger.info("Loading image model {} on {}", self._settings.image_model, self._settings.device)
        model = SentenceTransformer(
            self._settings.image_model,
            device=self._settings.device,
            cache_folder=self._settings.hf_home,
        )
        logger.info("Image model loaded")
        return model

    @property
    def model(self) -> Any:
        if self._model is None:
            with self._lock:
                if self._model is None:
                    self._model = self._load()
        return self._model

    def embed_images(self, images: list[Image.Image]) -> ImageEmbeddingResult:
        if not images:
            raise ValueError("images must not be empty")
        started = time.time()
        vectors = self.model.encode(
            images,
            batch_size=min(8, len(images)),
            normalize_embeddings=True,
            convert_to_numpy=True,
            show_progress_bar=False,
        )
        return self._to_result(vectors, started)

    def embed_texts(self, texts: list[str]) -> ImageEmbeddingResult:
        if not texts:
            raise ValueError("texts must not be empty")
        started = time.time()
        vectors = self.model.encode(
            texts,
            batch_size=min(16, len(texts)),
            normalize_embeddings=True,
            convert_to_numpy=True,
            show_progress_bar=False,
        )
        return self._to_result(vectors, started)

    @staticmethod
    def download_image(url: str, timeout: float = 15.0) -> Image.Image:
        """Download an image from an HTTP URL. Used when the backend passes URLs
        instead of raw bytes. For file:// URLs the backend should read bytes itself."""
        if not url.startswith(("http://", "https://")):
            raise ValueError("Only http(s) URLs are allowed in download_image.")
        resp = httpx.get(url, timeout=timeout)
        resp.raise_for_status()
        img = Image.open(io.BytesIO(resp.content)).convert("RGB")
        return img

    def _to_result(self, vectors: Any, started: float) -> ImageEmbeddingResult:
        emb_list = [v.tolist() for v in vectors]
        dim = len(emb_list[0]) if emb_list else self._settings.image_embedding_dim
        latency = int((time.time() - started) * 1000)
        return ImageEmbeddingResult(
            embeddings=emb_list,
            model_name=self._settings.image_model,
            model_version="sentence-transformers-clip",
            dimension=dim,
            latency_ms=latency,
        )


_svc: ImageEmbeddingService | None = None


def get_image_service() -> ImageEmbeddingService:
    global _svc
    if _svc is None:
        _svc = ImageEmbeddingService()
    return _svc
