"""v1 API surface — the versioned router mounted at ``/api/v1`` (ADR-029).

Segment routers are aggregated here. The foundation ships only ``system``
(operational endpoints); business segments (iam, finance, inventory, …) are added
with their bounded contexts.
"""

from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.system.router import router as system_router

api_v1_router = APIRouter()
api_v1_router.include_router(system_router)
