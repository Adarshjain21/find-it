"""Public health endpoints (no auth)."""
from __future__ import annotations

from fastapi import APIRouter

from .. import __version__
from ..core.config import get_settings
from ..schemas.common import HealthResponse, ServiceInfo
from ..services.model_registry import get_registry

router = APIRouter(tags=["health"])


@router.get("/health/live", response_model=HealthResponse)
async def live() -> HealthResponse:
    return HealthResponse(status="ok", checks={"app": "up"})


@router.get("/health/ready", response_model=HealthResponse)
async def ready() -> HealthResponse:
    # Phase 1: readiness mirrors liveness since no model is force-loaded yet.
    return HealthResponse(status="ok", checks={"app": "up", "models": "lazy"})


@router.get("/info", response_model=ServiceInfo)
async def info() -> ServiceInfo:
    s = get_settings()
    return ServiceInfo(
        version=__version__,
        device=s.device,
        model_registry=get_registry().describe(),
    )
