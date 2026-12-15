"""System segment — liveness and readiness probes.

These endpoints are operational: they expose no tenant data and require no
authentication (they are consumed by the platform, not by the SPA).
"""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Request, Response, status
from pydantic import BaseModel

from app import __version__
from app.infrastructure.db.health import database_is_ready

router = APIRouter(prefix="/system", tags=["system"])


class HealthResponse(BaseModel):
    """Liveness payload — the process is up and serving."""

    status: Literal["ok"] = "ok"
    version: str
    environment: str


class ReadinessResponse(BaseModel):
    """Readiness payload — per-dependency status."""

    status: Literal["ready", "degraded"]
    checks: dict[str, bool]


@router.get("/health", response_model=HealthResponse, summary="Liveness probe")
async def health(request: Request) -> HealthResponse:
    settings = request.app.state.settings
    return HealthResponse(version=__version__, environment=settings.environment)


@router.get(
    "/readiness",
    response_model=ReadinessResponse,
    summary="Readiness probe (dependency checks)",
    responses={
        status.HTTP_503_SERVICE_UNAVAILABLE: {
            "model": ReadinessResponse,
            "description": "One or more dependencies are unavailable",
        }
    },
)
async def readiness(request: Request, response: Response) -> ReadinessResponse:
    engine = request.app.state.engine
    db_ready = await database_is_ready(engine) if engine is not None else False
    if not db_ready:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return ReadinessResponse(
        status="ready" if db_ready else "degraded",
        checks={"database": db_ready},
    )
