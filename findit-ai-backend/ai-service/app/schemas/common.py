"""Common response schemas."""
from __future__ import annotations

from typing import Any, Generic, TypeVar

from pydantic import BaseModel, ConfigDict, Field

T = TypeVar("T")


class ServiceInfo(BaseModel):
    # `model_registry` collides with Pydantic v2's reserved `model_` namespace.
    model_config = ConfigDict(protected_namespaces=())

    service: str = "findit-ai-service"
    version: str
    device: str
    model_registry: dict[str, Any] = Field(default_factory=dict)


class HealthResponse(BaseModel):
    status: str = "ok"
    checks: dict[str, Any] = Field(default_factory=dict)
