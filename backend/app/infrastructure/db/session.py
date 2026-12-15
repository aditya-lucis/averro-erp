"""Session and transaction helpers — the application use case owns the boundary.

Rules (database standards, AGENTS.md §8):

  * One transaction per use case; repositories join the supplied session.
  * Commit only after every operation succeeds; roll back and re-raise on error.
  * Never hold a transaction open across an external HTTP/LLM call.
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

TENANT_SETTING = "averro.tenant_id"


@asynccontextmanager
async def session_scope(factory: async_sessionmaker[AsyncSession]) -> AsyncIterator[AsyncSession]:
    """Open a transaction-bound session; commit on success, roll back on error.

    The ``async with session.begin()`` block commits when it exits cleanly and
    rolls back when an exception propagates — the exception is never swallowed.
    """
    session = factory()
    try:
        async with session.begin():
            yield session
    finally:
        await session.close()


async def set_tenant_context(session: AsyncSession, tenant_id: UUID) -> None:
    """Bind the RLS tenant for the **current** transaction (``SET LOCAL``).

    The value must come from *verified JWT claims* — never from a request
    parameter or header (AGENTS.md §2.5, BR-MT-03). Policies use
    ``USING (tenant_id = current_setting('averro.tenant_id')::uuid)``; a
    mismatch yields no rows rather than an error, so this must always be set
    before any tenant-scoped statement runs.
    """
    await session.execute(
        text(f"SELECT set_config('{TENANT_SETTING}', :tenant_id, true)"),
        {"tenant_id": str(tenant_id)},
    )
