# Averro ERP Suite — Fullstack Engineering Foundation

**Where Wisdom Drives Business.** Multi-tenant, Indonesian-market SaaS ERP
(8 modules + Wisdom Engine AI + platform admin) for mid-sized businesses —
NetSuite-class breadth with automated Coretax-era tax compliance.

> **Status:** Approved frontend (all gates green) + fullstack engineering
> foundation. **Backend foundation scaffold exists** (Issue #1 / PR #5 — FastAPI
> composition root, layered package structure, health/readiness, RFC 7807 error
> handling, baseline Alembic migration, and CI). **No ERP domain, database schema,
> or committed OpenAPI contract exists yet** — those prepare the structure future
> engineering must follow. No fabricated integration: in-browser demo data is
> always labeled DEMO.

## Quickstart (frontend)

```bash
cd frontend
npm ci
npm run dev          # http://localhost:3000 — demo mode (VITE_API_MODE=mock)
```

Demo accounts (mock mode): CFO `hendra.wibowo@majujaya.co.id` / `averro123`
(others in `frontend/README.md`). Or use the login-page account picker.

## Quickstart (backend foundation)

```bash
cd backend
uv sync --all-extras                                  # Python 3.12 pinned via .python-version
uv run uvicorn app.main:app --reload --port 8000      # http://localhost:8000
# System probe: http://localhost:8000/api/v1/system/health
```

The scaffold serves OpenAPI at runtime (`/api/v1/openapi.json`); no schema
artifact is committed yet. See `backend/README.md` for details.

## Validation gates

```bash
# Frontend (verified 2026-12-14)
cd frontend
npm run typecheck    # 0 errors
npm run lint         # 0 errors (stylistic warnings tracked)
npm run test:unit    # 185/185 (11 spec files)
npm run test:e2e     # 22/22 (Playwright/Chromium)
npm run build        # production build

# Backend foundation (verified 2026-12-15)
cd backend
uv run ruff check .      # 0 issues
uv run mypy app          # 0 errors (strict)
uv run lint-imports      # layer contracts kept
uv run pytest            # 10 tests
```

## Repository map

| Path | Content |
|---|---|
| **AGENTS.md** | Engineering constitution — **start here** |
| `frontend/` | The approved Vue 3 + TypeScript + Tailwind CSS 4 application (240 src files, 8 modules, personalization engine, design-token theming) |
| `backend/` | FastAPI foundation scaffold — layered packages, health/readiness, RFC 7807 `AVG-*` errors, tenant context, async DB session, Alembic baseline, CI (Issue #1 / PR #5) |
| `docs/` | Architecture, engineering, standards, database, components, decisions, modules, API, security, testing, release documentation |
| `contracts/` | API contract boundary + gap register (OpenAPI served at runtime; committed artifact pending) |
| `.github/` | Frontend + backend CI workflows + Copilot instructions adapter |

## Non-negotiables

1. **No code before a plan, a GitHub issue, and user approval.**
2. **Reuse before create** — the component registry is the inventory.
3. **Modular monolith** (ADR-001); PostgreSQL transactions are mandatory for
   atomicity; financial integrity is never weakened for UI convenience.
4. **Backend enforces** — frontend permission gating is UX affordance only.
5. **Honest reporting** — never claim a test/build/issue that was not really run/created.

Read `docs/README.md` for the full documentation map.
