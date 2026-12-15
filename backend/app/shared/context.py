"""Request-scoped context (correlation id, tenant) backed by :mod:`contextvars`.

The correlation id is echoed on every response as ``X-Request-ID`` and is safe to
surface to users for support lookup — it is never a token or secret
(AGENTS.md §10; consumed by ``frontend/src/api/http.ts``).

``tenant_id`` is set **only** from verified JWT claims once authentication lands;
it is never populated from a request parameter or header (AGENTS.md §2.5,
BR-MT-03).
"""

from __future__ import annotations

from contextvars import ContextVar, Token
from uuid import UUID

_request_id: ContextVar[str | None] = ContextVar("averro_request_id", default=None)
_tenant_id: ContextVar[UUID | None] = ContextVar("averro_tenant_id", default=None)


def set_request_id(value: str) -> Token[str | None]:
    """Bind the correlation id for the current request context."""
    return _request_id.set(value)


def get_request_id() -> str | None:
    """Return the correlation id for the current request context, if any."""
    return _request_id.get()


def reset_request_id(token: Token[str | None]) -> None:
    """Restore the previous correlation id (used by middleware teardown)."""
    _request_id.reset(token)


def set_tenant_id(value: UUID | None) -> Token[UUID | None]:
    """Bind the active tenant for the current request context."""
    return _tenant_id.set(value)


def get_tenant_id() -> UUID | None:
    """Return the active tenant, or ``None`` when unauthenticated."""
    return _tenant_id.get()


def reset_tenant_id(token: Token[UUID | None]) -> None:
    """Restore the previous tenant context."""
    _tenant_id.reset(token)
