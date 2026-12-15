"""RFC 7807 problem-details errors and the unified ``AVG-*`` code catalog (ADR-024).

Every error this API returns has one JSON shape, which the approved frontend
already consumes (``frontend/src/api/http.ts``)::

    {
      "type": "about:blank",
      "title": "Not found",
      "status": 404,
      "detail": "…",
      "code": "AVG-SYS-0404",
      "instance": "/api/v1/…",
      "errors": [{"field": "email", "message": "…"}]
    }

Security (AGENTS.md §10): responses never leak stack traces, SQL, tokens or
internals — unexpected failures are logged server-side and reported generically.
"""

from __future__ import annotations

import http
import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.responses import Response

from app.domain.errors import DomainError
from app.shared.context import get_request_id

logger = logging.getLogger("averro.api.errors")


class ErrorCode:
    """``AVG-*`` catalog (ADR-024). Prefix maps to a bounded context.

    Add new codes here as modules land — never inline a literal code in a router.
    """

    SYS_0404 = "AVG-SYS-0404"  # generic resource not found
    SYS_0500 = "AVG-SYS-0500"  # unexpected server error
    VAL_0422 = "AVG-VAL-0422"  # request validation failed
    AUTH_0001 = "AVG-AUTH-0001"  # unauthenticated
    AUT_0003 = "AVG-AUT-0003"  # forbidden — missing permission


# Fallback codes for statuses raised by Starlette itself (routing, methods, …).
_STATUS_CODES: dict[int, str] = {
    400: ErrorCode.VAL_0422,
    401: ErrorCode.AUTH_0001,
    403: ErrorCode.AUT_0003,
    404: ErrorCode.SYS_0404,
    405: "AVG-SYS-0405",
    409: "AVG-SYS-0409",
    422: ErrorCode.VAL_0422,
    429: "AVG-SYS-0429",
    500: ErrorCode.SYS_0500,
    503: "AVG-SYS-0503",
}


class FieldError(BaseModel):
    """A single field-level validation failure."""

    field: str
    message: str


class ProblemDetail(BaseModel):
    """RFC 7807 problem-details body (ADR-024)."""

    type: str = "about:blank"
    title: str
    status: int
    detail: str = ""
    code: str
    instance: str | None = None
    errors: list[FieldError] = []


def _reason_phrase(status_code: int) -> str:
    try:
        return http.HTTPStatus(status_code).phrase
    except ValueError:
        return "Error"


def problem_response(
    *,
    status_code: int,
    code: str,
    title: str,
    detail: str = "",
    errors: list[FieldError] | None = None,
    instance: str | None = None,
    headers: dict[str, str] | None = None,
) -> JSONResponse:
    """Build a problem-details response, always carrying the correlation id."""
    body = ProblemDetail(
        status=status_code,
        code=code,
        title=title,
        detail=detail,
        errors=errors or [],
        instance=instance,
    )
    response_headers = dict(headers or {})
    request_id = get_request_id()
    if request_id:
        response_headers.setdefault("X-Request-ID", request_id)
    return JSONResponse(
        status_code=status_code,
        content=body.model_dump(exclude_none=True),
        headers=response_headers,
    )


def _handle_domain_error(request: Request, exc: Exception) -> Response:
    if not isinstance(exc, DomainError):
        return _handle_unexpected(request, exc)
    return problem_response(
        status_code=exc.status_code,
        code=exc.code,
        title=exc.title,
        detail=exc.detail,
        errors=[FieldError(field=e["field"], message=e["message"]) for e in exc.errors],
        instance=request.url.path,
    )


def _handle_validation_error(request: Request, exc: Exception) -> Response:
    if not isinstance(exc, RequestValidationError):
        return _handle_unexpected(request, exc)
    errors: list[FieldError] = []
    for err in exc.errors():
        loc = err.get("loc") or ()
        field = ".".join(str(part) for part in loc if isinstance(part, str))
        errors.append(FieldError(field=field, message=str(err.get("msg") or "Invalid value")))
    return problem_response(
        status_code=422,
        code=ErrorCode.VAL_0422,
        title="Validation failed",
        detail="One or more fields are invalid.",
        errors=errors,
        instance=request.url.path,
    )


def _handle_http_exception(request: Request, exc: Exception) -> Response:
    if not isinstance(exc, StarletteHTTPException):
        return _handle_unexpected(request, exc)
    code = _STATUS_CODES.get(exc.status_code, f"AVG-SYS-{exc.status_code:04d}")
    detail = exc.detail if isinstance(exc.detail, str) else ""
    return problem_response(
        status_code=exc.status_code,
        code=code,
        title=_reason_phrase(exc.status_code),
        detail=detail,
        instance=request.url.path,
        headers=getattr(exc, "headers", None),
    )


def _handle_unexpected(request: Request, exc: Exception) -> Response:
    logger.exception("Unhandled error on %s %s", request.method, request.url.path, exc_info=exc)
    return problem_response(
        status_code=500,
        code=ErrorCode.SYS_0500,
        title="Internal server error",
        detail="An unexpected error occurred. Quote the correlation id when contacting support.",
        instance=request.url.path,
    )


def register_exception_handlers(app: FastAPI) -> None:
    """Attach the RFC 7807 error handlers to the application (ADR-024)."""
    app.add_exception_handler(DomainError, _handle_domain_error)
    app.add_exception_handler(RequestValidationError, _handle_validation_error)
    app.add_exception_handler(StarletteHTTPException, _handle_http_exception)
    app.add_exception_handler(Exception, _handle_unexpected)
