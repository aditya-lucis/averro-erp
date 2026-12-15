"""API layer — FastAPI routers.

Responsibility is limited to request/response validation (Pydantic), authentication
and idempotency handling. Business logic lives in :mod:`app.application` use cases;
database queries never live in a route handler (AGENTS.md §2, §7).
"""
