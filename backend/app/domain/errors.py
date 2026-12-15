"""Domain-level errors — pure and framework-free (import-linter: domain-independence).

Raised by domain services and application use cases and translated into RFC 7807
problem-details by the API layer (:mod:`app.shared.errors`). Keep this module free
of FastAPI / SQLAlchemy imports.
"""

from __future__ import annotations


class DomainError(Exception):
    """Base class for expected, user-presentable domain failures.

    ``code`` is an ``AVG-*`` catalog identifier (ADR-024). Subclasses narrow the
    meaning by overriding the class attributes.
    """

    status_code: int = 400
    code: str = "AVG-SYS-0400"
    title: str = "Domain error"

    def __init__(
        self,
        detail: str = "",
        *,
        code: str | None = None,
        title: str | None = None,
        status: int | None = None,
        errors: list[dict[str, str]] | None = None,
    ) -> None:
        if code is not None:
            self.code = code
        if title is not None:
            self.title = title
        if status is not None:
            self.status_code = status
        self.detail = detail
        self.errors: list[dict[str, str]] = errors or []
        super().__init__(self.detail or self.title)


class NotFoundError(DomainError):
    """A requested resource does not exist."""

    status_code = 404
    code = "AVG-SYS-0404"
    title = "Not found"


class ConflictError(DomainError):
    """The request conflicts with current state (concurrency, duplicate, lock)."""

    status_code = 409
    code = "AVG-SYS-0409"
    title = "Conflict"


class ValidationError(DomainError):
    """Input violates a domain rule (distinct from schema validation)."""

    status_code = 422
    code = "AVG-VAL-0422"
    title = "Validation failed"


class UnauthenticatedError(DomainError):
    """No valid authentication was supplied."""

    status_code = 401
    code = "AVG-AUTH-0001"
    title = "Unauthorized"


class PermissionDeniedError(DomainError):
    """Authenticated but lacking the required permission."""

    status_code = 403
    code = "AVG-AUT-0003"
    title = "Forbidden"
