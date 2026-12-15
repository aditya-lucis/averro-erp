"""Dependency health probes for readiness checks."""

from __future__ import annotations

import logging

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine

logger = logging.getLogger("averro.db.health")


async def database_is_ready(engine: AsyncEngine) -> bool:
    """Return ``True`` when a ``SELECT 1`` succeeds.

    Readiness must never raise: a probe that throws is indistinguishable from a
    dead process and breaks orchestrator rollouts (AGENTS.md §8), so failures are
    logged and reported as ``False``.
    """
    try:
        async with engine.connect() as connection:
            await connection.execute(text("SELECT 1"))
    except Exception:
        logger.warning("Database readiness probe failed", exc_info=True)
        return False
    return True
