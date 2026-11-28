"""Internal-token auth shared with the NestJS backend."""
from __future__ import annotations

from fastapi import Depends, Header, HTTPException, status

from .config import Settings, get_settings


async def require_internal_token(
    x_internal_token: str | None = Header(default=None, alias="X-Internal-Token"),
    settings: Settings = Depends(get_settings),
) -> None:
    if not x_internal_token or x_internal_token != settings.ai_internal_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing internal service token.",
        )
