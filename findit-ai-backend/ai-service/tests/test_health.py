"""Phase-1 smoke tests for the AI service."""
from __future__ import annotations

import os

import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("AI_INTERNAL_TOKEN", "test-token-1234567890abcd")

from app.main import app  # noqa: E402

client = TestClient(app)


def test_live() -> None:
    r = client.get("/health/live")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_info_has_registry() -> None:
    r = client.get("/info")
    assert r.status_code == 200
    body = r.json()
    assert "model_registry" in body
    for key in ("embedding", "reranker", "image", "llm"):
        assert key in body["model_registry"]


def test_extract_requires_token() -> None:
    r = client.post("/ai/extract", json={"text": "hi"})
    assert r.status_code == 401


def test_extract_with_token_degraded_when_no_ollama() -> None:
    """Ollama is not running during unit tests; endpoint must degrade gracefully."""
    r = client.post(
        "/ai/extract",
        json={"text": "I lost my phone"},
        headers={"X-Internal-Token": os.environ["AI_INTERNAL_TOKEN"]},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["degraded"] is True
    assert body["extracted"]["intent"] == "unknown"
    assert body["original_query"] == "I lost my phone"
