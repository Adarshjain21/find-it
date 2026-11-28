"""LLM client for structured extraction.

Primary: Ollama (local inference) with JSON mode on Qwen2.5 Instruct.
Fallback: raise a DegradedError — caller decides what to do.

HF-transformers path is intentionally left out of Phase 5 because loading a 3B
instruction model on CPU adds a multi-second cold start that stalls booting;
Ollama handles model lifecycle out of process and is the right production path.
"""
from __future__ import annotations

import json
import time
from dataclasses import dataclass
from typing import Any

import httpx
from loguru import logger
from pydantic import ValidationError

from ..core.config import Settings
from ..schemas.extract import ExtractedFields

SYSTEM_PROMPT = """You are an entity extraction system for a lost-and-found platform.
Given a free-text description, return a JSON object with these fields EXACTLY (never invent values):

- intent: one of "lost_item_search" | "found_item_search" | "report_lost" | "report_found" | "unknown"
- category: string or null (e.g. "mobile_phone", "wallet", "backpack")
- item_type: string or null (short noun phrase for the item)
- brand: string or null (e.g. "Apple", "Samsung")
- model: string or null (e.g. "iPhone 13")
- color: string or null (lowercase)
- distinctive_features: list of short strings (empty list if none)
- location: string or null (literal phrase from the input, no guessing)
- date_iso: string ISO-8601 or null (resolve relative dates using REFERENCE_TIMESTAMP / TIMEZONE)
- time_period: one of "morning" | "afternoon" | "evening" | "night" or null
- language: "en" or "hi" (detect from input)

Rules:
- If a field is not stated or clearly implied, return null (or empty list for distinctive_features).
- Do NOT output anything other than the JSON object.
- Preserve the user's language in `language`; still return keys in English.
"""


class DegradedError(RuntimeError):
    """Raised when the LLM cannot produce a valid structured answer."""


@dataclass
class LLMResult:
    extracted: ExtractedFields
    model_name: str
    model_version: str
    latency_ms: int


class OllamaLLMClient:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._client = httpx.AsyncClient(timeout=30.0)

    async def health(self) -> bool:
        try:
            r = await self._client.get(f"{self._settings.ollama_url}/api/tags")
            return r.status_code == 200
        except Exception:  # noqa: BLE001
            return False

    async def extract(
        self,
        text: str,
        reference_timestamp: str | None,
        timezone: str | None,
    ) -> LLMResult:
        model = self._settings.llm_model
        prompt = self._build_prompt(text, reference_timestamp, timezone)

        started = time.time()
        try:
            r = await self._client.post(
                f"{self._settings.ollama_url}/api/generate",
                json={
                    "model": model,
                    "prompt": prompt,
                    "system": SYSTEM_PROMPT,
                    "stream": False,
                    "format": "json",
                    "options": {"temperature": 0.1, "num_predict": 512},
                },
            )
        except httpx.HTTPError as exc:
            raise DegradedError(f"ollama_unreachable: {exc}") from exc

        latency_ms = int((time.time() - started) * 1000)

        if r.status_code != 200:
            raise DegradedError(f"ollama_http_{r.status_code}")

        payload: dict[str, Any] = r.json()
        raw = payload.get("response", "")
        if not raw:
            raise DegradedError("ollama_empty_response")

        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError as exc:
            logger.warning("ollama returned non-JSON: {}", raw[:400])
            raise DegradedError(f"json_parse_error: {exc}") from exc

        try:
            extracted = ExtractedFields(**parsed)
        except ValidationError as exc:
            # Try to salvage: coerce None defaults in missing fields.
            logger.warning("ollama JSON failed schema: {}", exc)
            safe = self._coerce_defaults(parsed)
            try:
                extracted = ExtractedFields(**safe)
            except ValidationError as exc2:
                raise DegradedError(f"schema_validation_failed: {exc2}") from exc2

        return LLMResult(
            extracted=extracted,
            model_name=f"ollama:{model}",
            model_version=payload.get("model") or model,
            latency_ms=latency_ms,
        )

    @staticmethod
    def _build_prompt(text: str, reference_timestamp: str | None, timezone: str | None) -> str:
        parts = []
        if reference_timestamp:
            parts.append(f"REFERENCE_TIMESTAMP: {reference_timestamp}")
        if timezone:
            parts.append(f"TIMEZONE: {timezone}")
        parts.append(f"INPUT: {text}")
        parts.append("Return ONLY the JSON object.")
        return "\n".join(parts)

    @staticmethod
    def _coerce_defaults(d: dict[str, Any]) -> dict[str, Any]:
        safe = dict(d)
        for key in (
            "intent",
            "category",
            "item_type",
            "brand",
            "model",
            "color",
            "location",
            "date_iso",
            "time_period",
            "language",
        ):
            safe.setdefault(key, None)
        safe.setdefault("distinctive_features", [])
        if safe.get("intent") in (None, ""):
            safe["intent"] = "unknown"
        if safe.get("language") in (None, ""):
            safe["language"] = "en"
        return safe
