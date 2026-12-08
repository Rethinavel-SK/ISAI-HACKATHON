from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "AgentOps AI"
    app_version: str = "1.0.0"

    # LLM Configuration
    llm_provider: str = "auto"  # auto | gemini | openai | demo
    primary_llm_provider: str = "gemini"  # gemini | openai

    gemini_api_key: str = ""
    gemini_api_key_1: str = ""
    gemini_api_key_2: str = ""

    openai_api_key: str = ""
    openai_api_key_1: str = ""
    openai_api_key_2: str = ""

    gemini_model: str = "gemini-2.5-flash"
    openai_model: str = "gpt-4.1-mini"
    llm_timeout_seconds: float = 30.0

    # Database & Vector Store
    database_url: str = "sqlite:///./agentops.db"
    chroma_persist_directory: str = "./data/chroma"

    # Security / Auth
    jwt_secret_key: str = "agentops-dev-secret-key-change-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 720

    # CORS
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def resolved_gemini_key(self) -> str:
        return (
            self.gemini_api_key_1.strip()
            or self.gemini_api_key.strip()
            or self.gemini_api_key_2.strip()
        )

    @property
    def resolved_openai_key(self) -> str:
        return (
            self.openai_api_key_1.strip()
            or self.openai_api_key.strip()
            or self.openai_api_key_2.strip()
        )

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def effective_llm_mode(self) -> str:
        provider = self.llm_provider.lower().strip()
        has_gemini = bool(self.resolved_gemini_key)
        has_openai = bool(self.resolved_openai_key)

        if provider == "demo":
            return "demo"
        if provider == "gemini" and has_gemini:
            return "gemini"
        if provider == "openai" and has_openai:
            return "openai"
        if provider == "auto":
            primary = self.primary_llm_provider.lower().strip()
            if primary == "gemini" and has_gemini:
                return "gemini"
            if primary == "openai" and has_openai:
                return "openai"
            if has_gemini:
                return "gemini"
            if has_openai:
                return "openai"
        return "demo"


@lru_cache
def get_settings() -> Settings:
    return Settings()
