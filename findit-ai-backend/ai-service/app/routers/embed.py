"""Embedding endpoints.

- /ai/embed/text        : BGE-M3 multilingual text embedding (1024-d, Phase 6)
- /ai/embed/image       : CLIP image embedding (512-d, Phase 9) – accepts http(s) URLs
- /ai/embed/image/bytes : CLIP image embedding from multipart upload (Phase 9)
- /ai/embed/image/text  : CLIP text query embedding into the image space (Phase 9)
"""
from __future__ import annotations

import io

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from PIL import Image

from ..core.security import require_internal_token
from ..schemas.embed import (
    ImageEmbedRequest,
    ImageEmbedResponse,
    ImageTextQueryRequest,
    TextEmbedRequest,
    TextEmbedResponse,
)
from ..services.embedding_service import get_text_embedding_service
from ..services.image_service import get_image_service

router = APIRouter(prefix="/ai", tags=["ai"], dependencies=[Depends(require_internal_token)])


@router.post("/embed/text", response_model=TextEmbedResponse)
async def embed_text(payload: TextEmbedRequest) -> TextEmbedResponse:
    svc = get_text_embedding_service()
    try:
        result = svc.embed(payload.texts, normalize=payload.normalize)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Embedding failed: {exc}",
        ) from exc
    return TextEmbedResponse(
        embeddings=result.embeddings,
        dimension=result.dimension,
        model_name=result.model_name,
        model_version=result.model_version,
        latency_ms=result.latency_ms,
    )


@router.post("/embed/image", response_model=ImageEmbedResponse)
async def embed_image_by_url(payload: ImageEmbedRequest) -> ImageEmbedResponse:
    svc = get_image_service()
    try:
        imgs = [svc.download_image(u) for u in payload.image_urls]
        result = svc.embed_images(imgs)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Image embedding failed: {exc}",
        ) from exc
    return ImageEmbedResponse(
        embeddings=result.embeddings,
        dimension=result.dimension,
        model_name=result.model_name,
        model_version=result.model_version,
        latency_ms=result.latency_ms,
    )


@router.post("/embed/image/bytes", response_model=ImageEmbedResponse)
async def embed_image_bytes(files: list[UploadFile] = File(...)) -> ImageEmbedResponse:
    if not files:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No files uploaded.")
    svc = get_image_service()
    try:
        images: list[Image.Image] = []
        for f in files:
            raw = await f.read()
            if not raw:
                continue
            images.append(Image.open(io.BytesIO(raw)).convert("RGB"))
        if not images:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="All uploaded files were empty.")
        result = svc.embed_images(images)
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Image embedding failed: {exc}",
        ) from exc
    return ImageEmbedResponse(
        embeddings=result.embeddings,
        dimension=result.dimension,
        model_name=result.model_name,
        model_version=result.model_version,
        latency_ms=result.latency_ms,
    )


@router.post("/embed/image/text", response_model=ImageEmbedResponse)
async def embed_image_text(payload: ImageTextQueryRequest) -> ImageEmbedResponse:
    """Embed a text query into CLIP's image space (for text-to-image search)."""
    svc = get_image_service()
    try:
        result = svc.embed_texts([payload.text])
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Text-in-image-space embedding failed: {exc}",
        ) from exc
    return ImageEmbedResponse(
        embeddings=result.embeddings,
        dimension=result.dimension,
        model_name=result.model_name,
        model_version=result.model_version,
        latency_ms=result.latency_ms,
    )
