"""FastAPI application factory — the composition root of the modular monolith.

Composition only: this module wires settings, logging, middleware, error handlers
and the versioned router. It contains no business logic (AGENTS.md §2).

Mount path is ``{API_PREFIX}/{API_VERSION}`` = ``/api/v1`` by default, matching
``frontend/src/api/http.ts`` (``VITE_API_BASE_URL`` + ``VITE_API_VERSION``).
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncEngine

from app import __version__
from app.api.v1 import api_v1_router
from app.infrastructure.db.engine import build_engine, build_session_factory
from app.shared.config import Settings, get_settings
from app.shared.errors import register_exception_handlers
from app.shared.logging_config import configure_logging
from app.shared.middleware import RequestContextMiddleware


@asynccontextmanager
async def _lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Own process-scoped resources: build the engine on startup, dispose it on shutdown."""
    settings: Settings = app.state.settings
    engine: AsyncEngine = build_engine(settings)
    app.state.engine = engine
    app.state.session_factory = build_session_factory(engine)
    try:
        yield
    finally:
        await engine.dispose()


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build a fully-wired FastAPI application.

    A factory (rather than a module-level singleton) keeps tests able to inject
    their own settings and keeps import side effects to a minimum.
    """
    resolved = settings if settings is not None else get_settings()
    configure_logging(resolved)

    docs_enabled = not resolved.is_production
    base_path = resolved.api_base_path

    app = FastAPI(
        title="Averro ERP Suite API",
        version=__version__,
        description="Modular monolith backend (ADR-001) — Where Wisdom Drives Business.",
        lifespan=_lifespan,
        docs_url=f"{base_path}/docs" if docs_enabled else None,
        redoc_url=None,
        openapi_url=f"{base_path}/openapi.json" if docs_enabled else None,
    )
    app.state.settings = resolved
    app.state.engine = None
    app.state.session_factory = None

    # CORS first, then the correlation middleware: the last one added is the
    # outermost, so preflight responses carry an X-Request-ID too. Origins come
    # from settings (never a wildcard) and X-Request-ID is exposed so the
    # browser can read it for support correlation (frontend/src/api/http.ts).
    app.add_middleware(
        CORSMiddleware,
        allow_origins=resolved.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID"],
    )
    app.add_middleware(RequestContextMiddleware)
    register_exception_handlers(app)
    app.include_router(api_v1_router, prefix=base_path)
    return app


app = create_app()
