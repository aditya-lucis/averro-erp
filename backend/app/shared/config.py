"""Application settings — the single source of runtime configuration.

Values come from environment variables (and an optional `.env` file, see
`.env.example`). Credentials and endpoints are never hardcoded and never logged
(AGENTS.md §10). The API surface defaults mirror the approved frontend so that
`VITE_API_BASE_URL=http://localhost:8000/api` + `VITE_API_VERSION=v1` resolve to
the versioned mount path produced by :attr:`Settings.api_base_path`.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

Environment = Literal["local", "test", "staging", "production"]


class Settings(BaseSettings):
    """Runtime configuration loaded from the environment."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # --- Runtime -------------------------------------------------------------
    environment: Environment = "local"
    debug: bool = False
    log_level: str = "INFO"

    # --- API surface (must stay compatible with the approved frontend) -------
    api_prefix: str = "/api"
    api_version: str = "v1"

    # --- Database (async driver) --------------------------------------------
    # Application role: no BYPASSRLS, not owner, not superuser (BR-MT-11).
    database_url: str = "postgresql+asyncpg://averro_app:change-me@localhost:5432/averro"
    db_echo: bool = False
    db_pool_size: int = Field(default=10, ge=1)
    db_pool_timeout_seconds: int = Field(default=5, ge=1)

    # --- Redis (cache, locks, rate limiting) --------------------------------
    redis_url: str = "redis://localhost:6379/0"

    # --- CORS (browser origin allowlist) ------------------------------------
    # Comma-separated. The Vite dev server runs on :3000; each environment lists
    # its explicit origins. Never a wildcard: credentials are allowed, and
    # ``*`` would be rejected by browsers in that case.
    cors_allowed_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    @property
    def api_base_path(self) -> str:
        """Versioned mount path, e.g. ``/api/v1`` (ADR-029 versioning)."""
        return f"{self.api_prefix.rstrip('/')}/{self.api_version.strip('/')}"

    @property
    def cors_origins(self) -> list[str]:
        """Parse the CORS allowlist, dropping blank entries."""
        return [origin.strip() for origin in self.cors_allowed_origins.split(",") if origin.strip()]

    @property
    def is_production(self) -> bool:
        """True when interactive API docs must be disabled."""
        return self.environment == "production"


@lru_cache
def get_settings() -> Settings:
    """Return the process-wide settings (cached; usable as a FastAPI dependency)."""
    return Settings()
