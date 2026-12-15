# TOOLCHAIN — Approved Engineering Tools & Usage Policy

**Status legend:** ✅ Configured & verified · 🟡 Selected, not yet configured · ⚪ To be
evaluated with justification.
Verified commands and results in this document were executed in this packaging run
(2026-12-14) or the backend foundation run (2026-12-15) unless marked otherwise.
**Never report a tool result you did not run.**

---

## 1. Required Engineering Capabilities → Coverage

| # | Capability | Tool (this repo) | Status |
|---|---|---|---|
| 1 | Version control (Git) | git | ✅ |
| 2 | GitHub repo & issue management | GitHub + `gh` CLI | ✅ |
| 3 | Dependency management w/ lockfiles | npm + `package-lock.json`; `uv` + `uv.lock` | ✅ / ✅ |
| 4 | Automated code formatting | Prettier-style via ESLint rules; `ruff format` | ✅ / ✅ |
| 5 | Static analysis & linting | ESLint 9 (flat config) + typescript-eslint; `ruff` | ✅ / ✅ |
| 6 | Type checking | vue-tsc (strict); `mypy --strict` | ✅ / ✅ |
| 7 | Unit testing | Vitest 3 + @vue/test-utils (jsdom); `pytest` | ✅ / ✅ |
| 8 | Integration testing | pytest + testcontainers (PostgreSQL) — pending first ERP feature | 🟡 |
| 9 | E2E testing | Playwright (Chromium) | ✅ |
| 10 | DB migration management | Alembic (baseline `0001`) | ✅ |
| 11 | DB transaction testing | pytest + real PostgreSQL + Hypothesis (property-based) — pending ERP domain | 🟡 |
| 12 | API contract validation | OpenAPI (FastAPI-generated, served at runtime) + schema-diff CI — pending | 🟡 |
| 13 | Security & dependency auditing | `npm audit`; pip-audit/SBOM (pending) | ✅ (npm) / 🟡 |
| 14 | Production build verification | `npm run build` (vue-tsc + vite) | ✅ |
| 15 | CI/CD validation | `.github/workflows/{frontend,backend}-ci.yml` | ✅ (validated on PRs) |
| 16 | Documentation & ADR tracking | `docs/` + ADR register | ✅ |

---

## 2. Frontend Toolchain (all ✅ configured in `frontend/`)

### 2.1 npm — dependency management
- **Purpose:** install/lock dependencies. **Why:** Node ecosystem standard; lockfile
  reproducibility is a release requirement (verified: `npm ci` + `npm run build` on a
  clean copy succeeds).
- **Install:** bundled with Node ≥ 20 (project built with Node 24/npm 11).
- **Commands:** `npm ci` (reproducible install — CI/production), `npm install <pkg>`
  (adds; must update lockfile in the same PR).
- **Agent integration:** run `npm ci` after checkout before any gate; never `--force`
  or lockfile bypasses.
- **Alternatives:** pnpm/yarn — rejected: no need; switching costs a migration ADR.

### 2.2 Vite 6 — build & dev server
- **Purpose:** dev server + production bundler; route-level code splitting (verified:
  60+ lazy chunks incl. isolated `three-3d` and `tiptap` chunks per ADR-014).
- **Commands:** `npm run dev` (port 3000), `npm run build`, `npm run preview`,
  `npm run analyze` (sourcemap bundle inspection).
- **Alternatives:** webpack/Rspack — rejected (Vite is the approved stack, ADR-011).

### 2.3 vue-tsc + TypeScript ~5.7 — type checking
- **Purpose:** strict type gate; runs inside `build` and standalone.
- **Commands:** `npm run typecheck` → **0 errors required** (verified this run).
- **Agent integration:** must pass before any PR; new `any`/unsafe casts fail review.

### 2.4 ESLint 9 (flat config, `eslint.config.js`) + eslint-plugin-vue + typescript-eslint
- **Purpose:** lint gate. **Commands:** `npm run lint` (add `--fix` for the bulk of
  stylistic warnings).
- **Status:** 0 errors / 6,079 warnings (stylistic: max-attributes-per-line etc.).
  Warnings are tracked tech-debt (P3); a bulk `--fix` is a separate chore PR.
- **Alternatives:** none — single linter policy.

### 2.5 Vitest 3 + @vue/test-utils + jsdom — unit/component tests
- **Commands:** `npm run test:unit` (CI mode), `npm run test:watch`.
- **Status:** 11 spec files / 185 tests — all pass (this run).
- **Conventions:** jsdom environment; specs live in `frontend/tests/unit/*.spec.ts`;
  cover shared systems (select, errors, format, notify, form, datatable,
  personalization, permissions, hotkeys, mock flows).

### 2.6 Playwright — E2E
- **Commands:** `npm run test:e2e` (Chromium headless; dev server auto-started,
  `reuseExistingServer`). **Status:** 5 spec files / 22 journeys — all pass (this run).
- **Notes:** browsers via `npx playwright install chromium`; mobile project is
  disabled by config (responsive checks via breakpoints + programmatic audits).

### 2.7 Tailwind CSS 4 (via `@tailwindcss/vite`)
- **Purpose:** styling with CSS-first `@theme` design tokens (`src/styles/app.css`).
- **Policy:** all colors/spacing via tokens and theme presets — **no hardcoded hex**.

### 2.8 Support libraries (runtime, approved)
pinia, vue-router, @tanstack/vue-query, zod, axios, vue-i18n, @headlessui/vue,
lucide-vue-next, chart.js + vue-chartjs, @tiptap/* (rich text), three (warehouse 3D
only, ADR-014), @fontsource-variable/inter + plus-jakarta-sans.
**Any new dependency requires PR justification (weight, license, need).**

### 2.9 Frontend audit scripts (`frontend/scripts/`)
Programmatic UI/UX audits used during QA: `ui-audit.mjs`, `ui-audit-programmatic.mjs`
(blank-page/clipping/console/a11y/dialog fit), `multi-viewport-overflow.mjs` (1280–1536
px), `perf-audit*.mjs` (duplicate requests, bundle), `settings-smoke.mjs`
(personalization smoke). Run ad hoc when touching layout/shell; document results.

---

## 3. Backend Toolchain (✅ configured in `backend/`, Issue #1 / PR #5)

> Selection policy: one tool per job, justified against the approved stack
> (Python 3.12+, FastAPI, SQLAlchemy 2.x, Alembic, PostgreSQL 16+, Redis, Celery —
> ADR-012/021/022). The rows below are installed and green in the foundation scaffold;
> integration tooling (testcontainers, Hypothesis) arrives with its first feature.

| Tool | Job | Why Averro needs it | Commands (when configured) | Alternatives & notes |
|---|---|---|---|---|
| **Python 3.12+** | runtime | Approved stack (ADR-012); one language with AI stack | `python --version` | — |
| **uv** | dependency + venv management, lockfile | Fast, lockfile-native (`uv.lock`); keeps CI deterministic like npm ci | `uv sync --frozen`, `uv lock`, `uv run pytest` | poetry/pip-tools — uv chosen; Python pinned 3.12 via `backend/.python-version` |
| **FastAPI 0.167+ / Pydantic v2** | API framework + boundary validation | Approved stack; OpenAPI generation (ADR-029 single contract) | `uv run uvicorn app.main:app --reload` | — |
| **SQLAlchemy 2.x** | ORM dual-mode (async API/sync workers) | ADR-022; repository pattern with tenant filtering | via pytest | raw SQL only with review |
| **Alembic** | migrations | Versioned, expand–contract (see DB standards §13) | `uv run alembic upgrade head`, `… downgrade -1`, `… revision -m "…"` | — |
| **pytest + pytest-asyncio** | unit/integration tests | 70/20/10 pyramid; transaction test scenarios (DB standards §12) | `uv run pytest`, `-k`, `--cov` | — |
| **testcontainers-python** | real-PostgreSQL tests | RLS/locking/isolation cannot be validated on mocks/SQLite (Stage 2 TC-INT) | via pytest fixtures | docker-compose db alternative |
| **Hypothesis** | property-based tests | financial invariants (balance, FIFO, WAC, 11% PPN, TER) are gate criteria (Stage 4 doc 13) | `@given(...)` | — |
| **ruff** | lint + format | one tool for both; import-linter companion enforces module boundaries (Stage 2 §10.6 — **CI-blocking**) | `uv run ruff check`, `ruff format` | black+flake8 (two tools) rejected |
| **mypy --strict** | static types | explicit contracts for domain layer | `uv run mypy app` | pyright acceptable alternative — choose at kickoff |
| **import-linter** | architecture boundary enforcement | bounded-context dependency rules block merge (Stage 4 §4) | `uv run lint-imports` | — |
| **pip-audit / SBOM (syft)** | Python dependency auditing | security capability #13, GA gate | CI scheduled | — |
| **Celery + Redis** | Class-C jobs, 5 queues | ADR-021 | worker unit commands | — |
| **Docker Compose** | local PostgreSQL/Redis | parity with CI integration tests | `docker compose up db redis` | — |

---

## 4. GitHub & CI/CD

- **GitHub** is the central work-tracking system (issues before code — see
  `GITHUB_WORKFLOW.md`). **`gh` CLI** for repository/issue/PR operations:
  `gh auth status` (verify FIRST — never assume), `gh repo view`, `gh issue create/list`,
  `gh pr create/checkout`, `gh run list/watch`.
- **CI workflows**: `.github/workflows/frontend-ci.yml` (on PR + push → `npm ci` →
  typecheck → lint → unit tests → build; E2E in a separate job with browser caching) and
  `.github/workflows/backend-ci.yml` (PostgreSQL 16 service → `uv sync --frozen` → ruff
  check/format → mypy → lint-imports → pytest → Alembic `upgrade head`/`downgrade base`).
  Both are validated on PRs.
- **Observability stack** (production, per Stage 4 doc 12 — when infra phase starts):
  OpenTelemetry, Prometheus, Grafana, Loki, Sentry.

---

## 5. Tool Selection Policy (binding)

1. Inspect existing dependencies before adding tools; one tool per job without a
   documented reason (duplicate linters/formatters/test runners are prohibited).
2. Do not replace working tools for fashion — replacements require an ADR.
3. No unnecessary dependencies (bundle weight matters — see perf-audit results).
4. Lockfiles are mandatory for both ecosystems; CI installs with the locked, offline
   mode (`npm ci` / `uv sync --frozen`).
5. Security auditing runs on schedule; findings are triaged as issues (label
   `security`), not ignored.

---

## 6. Standard Gate Sequence (today)

### Frontend

```bash
cd frontend
npm ci                  # reproducible install
npm run typecheck       # 0 errors
npm run lint            # 0 errors (warnings tracked)
npm run test:unit       # 185/185
npm run test:e2e        # 22/22 (chromium)
npm run build           # production build
```

### Backend (foundation)

```bash
cd backend
uv sync --frozen        # reproducible install
uv run ruff check .     # 0 issues
uv run ruff format --check .
uv run mypy app         # 0 errors
uv run lint-imports     # layer contracts kept
uv run pytest           # 10/10
uv run alembic upgrade head   # + downgrade base on a real database
```

All gates must be green before merge. **Never claim a gate passed without running it in
the change's own session**, and paste the actual command output summary into the PR.
