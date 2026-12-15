"""Async database engine and session factory (API tier — ADR-022).

One engine per process. The pool timeout is bounded so a saturated pool fails
fast instead of holding an HTTP request open indefinitely (database standards).
"""

from __future__ import annotations

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.shared.config import Settings


def build_engine(settings: Settings) -> AsyncEngine:
    """Create the process-wide async engine."""
    return create_async_engine(
        settings.database_url,
        echo=settings.db_echo,
        pool_size=settings.db_pool_size,
        pool_timeout=settings.db_pool_timeout_seconds,
        pool_pre_ping=True,
    )


def build_session_factory(engine: AsyncEngine) -> async_sessionmaker[AsyncSession]:
    """Create the session factory.

    Sessions are created per use case and never shared globally; repositories
    join a supplied session and never commit independently (AGENTS.md §8).
    """
    return async_sessionmaker(bind=engine, expire_on_commit=False, autoflush=False)
