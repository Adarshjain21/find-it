"""Centralised configuration using pydantic-settings."""
from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # --- HTTP server ---
    ai_host: str = Field(default="0.0.0.0", alias="AI_HOST")
    ai_port: int = Field(default=8000, alias="AI_PORT")
    ai_log_level: str = Field(default="info", alias="AI_LOG_LEVEL")
    ai_internal_token: str = Field(..., alias="AI_INTERNAL_TOKEN")

    # --- Models ---
    embedding_model: str = Field(default="BAAI/bge-m3", alias="EMBEDDING_MODEL")
    embedding_dim: int = Field(default=1024, alias="EMBEDDING_DIM")
    embedding_normalize: bool = Field(default=True, alias="EMBEDDING_NORMALIZE")

    reranker_model: str = Field(default="BAAI/bge-reranker-v2-m3", alias="RERANKER_MODEL")

    image_model: str = Field(default="sentence-transformers/clip-ViT-B-32", alias="IMAGE_MODEL")
    image_embedding_dim: int = Field(default=512, alias="IMAGE_EMBEDDING_DIM")

    llm_provider: Literal["ollama", "hf"] = Field(default="ollama", alias="LLM_PROVIDER")
    llm_model: str = Field(default="qwen2.5:3b-instruct", alias="LLM_MODEL")
    ollama_url: str = Field(default="http://localhost:11434", alias="OLLAMA_URL")

    enable_ocr: bool = Field(default=False, alias="ENABLE_OCR")
    ocr_lang: str = Field(default="en", alias="OCR_LANG")

    # --- Runtime ---
    device: Literal["cpu", "cuda", "mps"] = Field(default="cpu", alias="DEVICE")
    torch_num_threads: int = Field(default=4, alias="TORCH_NUM_THREADS")
    hf_home: str = Field(default="./hf_cache", alias="HF_HOME")

    # --- Locale ---
    default_timezone: str = Field(default="Asia/Kolkata", alias="DEFAULT_TIMEZONE")


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
