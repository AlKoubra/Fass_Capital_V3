"""Configuration centralisée FaaS Capital (pydantic-settings)."""
from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # LLM
    llm_model_app_agents: str = "ollama/qwen2.5-coder:7b"
    anthropic_api_key: str = ""
    ollama_url: str = "http://localhost:11434"

    # Services
    qdrant_url: str = "http://localhost:6333"
    database_url: str = "postgresql://faas:faas@localhost:5432/faas"


@lru_cache
def get_settings() -> Settings:
    return Settings()
