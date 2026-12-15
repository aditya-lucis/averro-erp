# Averro ERP Suite — Backend (FastAPI)

Foundation scaffold for the modular-monolith backend (ADR-001). **Setup phase only:
there is no ERP business domain yet.** Layers, transaction/tenant conventions and
CI gates are in place so the first feature PR starts from a working baseline.

> Governed by `AGENTS.md` (§6 plan → issue → approval → implement) and
> `docs/architecture/PROJECT_STRUCTURE.md` §4.

## Requirements

- Python **3.12** (pinned in `.python-version`)
- [uv](https://docs.astral.sh/uv/) for dependency management
- PostgreSQL 16+ (only needed for migrations and integration tests)

## Layout

```
app/
├── main.py              # FastAPI factory + lifespan (composition root)
├── api/v1/system/       # versioned API surface (health, readiness)
├── application/         # use cases — own the transaction boundary (empty yet)
├── domain/              # pure entities & rules, framework-free
├── infrastructure/db/   # async engine, session/transaction scope, tenant context
└── shared/              # config, RFC 7807 errors, request context, middleware
migrations/              # Alembic (baseline revision only; RLS from revision 0002+)
tests/                   # pytest (unit now; integration needs a real PostgreSQL)
```

Dependency direction (`app.api → app.application → app.infrastructure → app.domain`)
is enforced by **import-linter** in CI; boundary violations block merge.

## Setup

```powershell
uv sync                 # creates .venv and installs locked dependencies
Copy-Item .env.example .env   # then adjust DATABASE_URL etc. (never commit .env)
```

## Run

```powershell
uv run uvicorn app.main:app --reload
# Liveness:  http://localhost:8000/api/v1/system/health
# Readiness: http://localhost:8000/api/v1/system/readiness
# OpenAPI:   http://localhost:8000/api/v1/docs   (disabled when ENVIRONMENT=production)
```

## Quality gates (must be green before merge)

```powershell
uv run ruff check .
uv run ruff format --check .
uv run mypy                # strict, per pyproject [tool.mypy] files = ["app"]
uv run lint-imports        # architecture boundaries
uv run pytest -q           # unit tests
```

## Migrations

```powershell
uv run alembic upgrade head      # applies the baseline (no tables yet)
uv run alembic downgrade base    # forward-tested rollback
```

Every migration is Alembic-only, expand–contract, and RLS-aware from the first
table-bearing revision (`docs/database/DATABASE_TRANSACTION_STANDARDS.md`).

## Conventions enforced here

- RFC 7807 problem-details with `AVG-*` codes (ADR-024); `X-Request-ID` on every
  response; the frontend normalizes both (`frontend/src/api/http.ts`).
- Multi-tenancy: `tenant_id` comes from verified JWT claims and is bound per
  transaction via `SET LOCAL` (`app/infrastructure/db/session.py`); never from a
  request parameter (BR-MT-03).
- Money is `NUMERIC`; transactions are owned by use cases and never span external
  calls.
