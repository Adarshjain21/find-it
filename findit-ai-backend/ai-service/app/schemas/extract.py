"""LLM structured-extraction contract.

Illustrative schema matching the spec: every field is nullable, nothing invented.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ExtractRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=4000)
    language: Literal["en", "hi", "auto"] = "auto"
    reference_timestamp: str | None = Field(
        default=None,
        description="ISO-8601 timestamp used to resolve relative dates (e.g. 'yesterday').",
    )
    timezone: str | None = Field(
        default=None, description="IANA timezone; defaults to service's DEFAULT_TIMEZONE."
    )


class ExtractedFields(BaseModel):
    intent: Literal[
        "lost_item_search",
        "found_item_search",
        "report_lost",
        "report_found",
        "unknown",
    ] = "unknown"
    category: str | None = None
    item_type: str | None = None
    brand: str | None = None
    model: str | None = None
    color: str | None = None
    distinctive_features: list[str] = Field(default_factory=list)
    location: str | None = None
    date_iso: str | None = None
    time_period: Literal["morning", "afternoon", "evening", "night"] | None = None
    language: Literal["en", "hi"] = "en"


class ExtractResponse(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    original_query: str
    extracted: ExtractedFields
    model_name: str
    model_version: str
    latency_ms: int
    degraded: bool = False
    degraded_reason: str | None = None
