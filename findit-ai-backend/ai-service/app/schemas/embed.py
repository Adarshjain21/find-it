"""Text / image embedding contracts."""
from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class TextEmbedRequest(BaseModel):
    texts: list[str] = Field(..., min_length=1, max_length=256)
    normalize: bool | None = None


class TextEmbedResponse(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    embeddings: list[list[float]]
    dimension: int
    model_name: str
    model_version: str
    latency_ms: int


class ImageEmbedRequest(BaseModel):
    """Embed by URL. The backend calls this after uploading an image to its
    storage layer and emitting a short-lived GET URL."""

    image_urls: list[str] = Field(..., min_length=1, max_length=32)


class ImageTextQueryRequest(BaseModel):
    """Embed a text query into CLIP's shared space for text->image search."""

    text: str = Field(..., min_length=1, max_length=400)


class ImageEmbedResponse(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    embeddings: list[list[float]]
    dimension: int
    model_name: str
    model_version: str
    latency_ms: int
