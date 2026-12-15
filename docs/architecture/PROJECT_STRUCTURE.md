# PROJECT STRUCTURE — Averro ERP Suite Fullstack Foundation

**Document status:** Approved structure guide (package v1.0.0, 2026-12-14)
**Source authority:** Stage 1 (ADR-001/002/011/012), Stage 2 (§10.6 dependency rules),
Stage 4 (docs 01–03, ADR-040), Stage 5 (§4 workstreams), Stage 6 (AR-001…AR-032 review).

---

## 1. Why a Polyglot Monorepo

**Decision: single repository (monorepo) containing `frontend/` (TypeScript/Vue) and
`backend/` (Python/FastAPI) plus shared engineering assets (`docs/`, `contracts/`,
`.github/`, `scripts/`).**

Justification grounded in the approved documentation:

1. **The product is a Modular Monolith** (ADR-001, scored 41/45 vs microservices 28).
   One deployable application, one database, 13 bounded contexts. A monorepo mirrors
   this: cross-cutting changes (a new document type, a new accounting event, a new
   shared component) touch backend domain + API contract + frontend module in one
   reviewable change unit. Split repos would force multi-PR coordination for what the
   architecture deliberately keeps atomic.
2. **The contract is the seam, and it must be versioned with code.** ADR-029 makes
   OpenAPI the single contract with a 6-month deprecation policy. Keeping the contract
   artifacts next to both consumers guarantees they evolve under the same PR review
   and the same CI gate.
3. **Small team economics.** Stage 1 constraint: 9–10 engineers, burn rate
   Rp 250–350 jt/month. One repository = one CI pipeline, one issue tracker, one
   set of standards — the cheapest correct option. (NetSuite benchmark, S1 §6.1.)
4. **Import-linter and CI boundary enforcement** (Stage 2 §10.6, Stage 4 §4) assume a
   single place where the dependency graph can be linted as a whole.

Rejected alternatives:
- *Frontend-only repo now, backend repo later* — violates (2): the traceability and
  contract-review discipline this package establishes would break at the seam.
- *Polyrepo per module* — contradicts ADR-001 (that would be microservice-shaped
  versioning), and Stage 6 AR-001 already documents how schedule coordination across
  dependent work is the program's top risk; repos per module would multiply it.

---

## 2. Top-Level Layout (this package)

```
averro-erp-suite/
├── AGENTS.md                     # Engineering constitution (canonical)
├── README.md                     # Quickstart + repository map
├── CLAUDE.md                     # Agent adapter (thin, references AGENTS.md)
├── .env.example                  # Root environment policy (safe placeholders)
├── .gitignore                    # Polyglot ignores (node, python, build, secrets)
├── .github/
│   ├── copilot-instructions.md   # Agent adapter
│   └── workflows/                # frontend-ci.yml + backend-ci.yml (both validated)
├── frontend/                     # ★ THE APPROVED APPLICATION (Vue 3 + TS + Tailwind 4)
│   ├── src/                      # 240 source files — see §3 below
│   ├── tests/unit/               # 11 Vitest specs — 185 tests
│   ├── tests/e2e/                # 5 Playwright specs — 22 journeys
│   ├── docs/                     # 8 implementation documents (architecture, theme,
│   │                             #   personalization, migration, component library…)
│   ├── scripts/                  # Audit tooling (ui-audit, perf, overflow probes)
│   ├── public/                   # Static assets + brand
│   ├── package.json              # Pinned via package-lock.json
│   ├── .env.example              # Frontend vars (VITE_*) — mock/http mode
│   ├── eslint.config.js / tsconfig.json / vite.config.ts / playwright.config.ts
│   └── AVERRO_{QA_AUDIT_REPORT,SECURITY_AUDIT,TEST_REPORT,RELEASE_NOTES}.md
├── backend/                      # ★ FASTAPI FOUNDATION (Issue #1 / PR #5) — see §4
│   ├── app/                      #   api / application / domain / infrastructure / shared
│   ├── migrations/               #   Alembic (baseline 0001; ERP schema not started)
│   ├── tests/                    #   pytest — 10 tests (health, correlation, errors, CORS)
│   ├── pyproject.toml + uv.lock  #   Python 3.12 pinned via uv
│   └── README.md
├── contracts/
│   └── README.md                 # API contract boundary + gap register (runtime OpenAPI; artifact pending)
├── docs/                         # Engineering documentation (this package)
│   ├── README.md                 # Documentation map
│   ├── architecture/             # SYSTEM_OVERVIEW.md · PROJECT_STRUCTURE.md (this file)
│   │                             #   · DOCUMENTATION_TRACEABILITY.md
│   ├── engineering/             # TOOLCHAIN.md · GITHUB_WORKFLOW.md
│   ├── standards/               # CODING_STANDARDS.md
│   ├── database/                # DATABASE_TRANSACTION_STANDARDS.md
│   ├── components/              # COMPONENT_REGISTRY.md
│   ├── decisions/               # ADR-TEMPLATE.md · ADR-REGISTER.md
│   ├── modules/                 # MODULE_OVERVIEW.md
│   ├── api/                     # API_INTEGRATION_GUIDELINES.md
│   ├── security/                # SECURITY_BASELINE.md
│   ├── testing/                 # TESTING_STRATEGY.md
│   └── release/                 # RELEASE_CHECKLIST.md
└── AVERRO_PACKAGE_VALIDATION_REPORT.md
```

**Rule: no empty directories.** A directory appears when its first real file lands —
the backend foundation scaffold (`backend/`) now exists on that basis, while
`infrastructure/` and `tests/integration/` remain absent until their first real files
land. Their planned shapes are documented below.

---

## 3. Frontend Structure (as approved — do not redesign)

```
frontend/src/
├── main.ts / App.vue          # Bootstrap (Pinia, router, i18n, TanStack Query) + global
│                              #   error boundary, session-expired handling, hosts
│                              #   ToastHost/ConfirmHost
├── api/                       # ★ ONLY HTTP layer: http.ts (axios + interceptors:
│   │                          #   JWT, X-Request-ID, Idempotency-Key, 401 refresh),
│   ├── index.ts               #   api facade (Proxy; mock lazy-loaded)
│   ├── types.ts               #   Paginated<T>, ApiError, ApiFieldError…
│   └── mock/                  #   In-browser DEMO backend (deterministic seed 20261213,
│                              #   RBAC mirroring, document CRUD + workflow + audit)
├── components/
│   ├── ui/                    # 44 primitives (Button…RichTextEditor) + select/ core
│   ├── data/                  # DataTable (the enterprise table)
│   ├── domain/                # Document List/Form/Detail pages (config-driven),
│   │                          #   FinancialAmount, WorkflowStepper, ApprovalTimeline…
│   ├── feedback/              # InlineAlert, OfflineState
│   ├── layout/                # Sidebar, TopNav, RailNav, SecondarySidebar, Topbar,
│   │                          #   CommandPalette, WorkspaceMenu
│   ├── panel/                 # RightPanel + widget registry (7 widgets)
│   ├── dashboard/             # DashboardGrid + widget registry (15 widgets)
│   ├── settings/               # 11 personalization sections + Choice/ColorField
│   └── charts/                # Chart.js wrappers (Bar, Line, Doughnut)
├── composables/               # useConfirm, useFormGuard, useHotkeys, useOnline,
│                              #   useOptionSource, usePermission, useResource
├── constants/                 # navigation, statuses (+ state machine), permissions
│                              #   (~200 codes, 12 builtin roles, 7 SoD pairs)
├── modules/                   # ★ 8 business modules, each: index.ts (nav + routes),
│   └── <module>/              #   config.ts (DocTypeDefs → generic pages), pages/ (bespoke)
│                              #   + src/admin (18 pages) + src/ai (11 pages) + registry
├── personalization/           # Engine: schema (zod, per-leaf catch), store (Pinia,
│                              #   live preview, staged save), adapter (local/server),
│                              #   migration (version folding + legacy adoption), types
├── theme/                     # presets (9), color science (WCAG, ramps), apply.ts
├── services/notify.ts         # Notification/confirm facade
├── stores/                    # auth (session/permissions/companies), toast
├── utils/                     # format (IDR/dates/WIB), errors (400–504, retry
│                              #   policy), export (CSV ID-Excel), print, clipboard, debounce
├── navigation/model.ts        # useNavModel — permission-first nav resolution
├── router/                    # Lazy routes, permission guards, 403 handling
├── i18n/                      # vue-i18n id/en (~480 lines each)
├── layouts/AppShell.vue       # 4 navigation layouts + right panel + focus mode
├── views/                     # auth, common (Dashboard, Approvals, Search, Settings…)
├── types/                     # L, ColumnDef, DocTypeDef, master-data interfaces
└── styles/                    # app.css (design tokens) + themes.css (preset palettes)
```

Dependency direction inside the frontend (enforced by review, documented in
`AGENTS.md` §4.2): `views/modules/pages → domain components → ui components → composables/utils`,
with `api/`, `stores/`, `personalization/`, `theme/` as horizontal services. The
`api/` facade is the single origin of HTTP; `personalization/` the single owner of
user preferences; `theme/apply.ts` the only module that mutates document-level
presentation state.

---

## 4. Backend Structure (foundation in place; ERP domain pending)

Per ADR-012/022/040 and Stage 4 docs 01–02. The `backend/` skeleton (app layers,
Alembic migrations, pytest suite) exists as the foundation scaffold (Issue #1 / PR #5);
the bounded-context packages matching the 13 contexts and the ERP domain arrive with
their first feature. Create new directories only when their first file arrives.

```
backend/
├── pyproject.toml              # Python 3.12+, pinned lockfile (uv/pip-tools per TOOLCHAIN.md)
├── alembic.ini
├── migrations/                 # Alembic (expand–contract; RLS from migration #1)
│   └── versions/               #   one revision chain per bounded-context sequence
├── app/
│   ├── main.py                 # FastAPI factory, middleware chain (tenant context, auth)
│   ├── api/                    # LAYER 1 — routers per segment (16 API segments):
│   │   └── v1/{iam,org,accounting,finance,procurement,inventory,sales,production,
│   │            hcm,projects,bi,workflow,tax,ai,integration,system}/…
│   │                           #   Pydantic request/response models, authn, idempotency
│   │                           #   keys, NO business logic
│   ├── application/            # LAYER 2 — use cases own the transaction boundary
│   │   └── {finance,procurement,inventory,sales,production,hcm,project,bi,platform}/
│   │       ├── post_sales_invoice.py   # one use case = one transaction (Class A/B/C)
│   │       └── …                 #   orchestrates domain services + repositories
│   ├── domain/                 # LAYER 3 — pure entities & rules, framework-free
│   │   └── <context>/{entities,services,events}/…
│   │                           #   AccountingEngine, PeriodService, InventoryCosting…
│   ├── infrastructure/         # LAYER 4 — SQLAlchemy repositories (tenant-filtered),
│   │   ├── db/                 #   session/transaction management, outbox dispatcher,
│   │   ├── adapters/           #   Coretax/PJAP, SMTP, object storage, LLM providers
│   │   └── workers/           #   Celery tasks (5 canonical queues, ADR-021)
│   └── shared/                 # Cross-context kernels ONLY (workflow, audit, events)
└── tests/
    ├── unit/                   # pytest — domain rules
    ├── integration/            # ★ real PostgreSQL (testcontainers): transactions,
    │                            #   RLS isolation (100 patterns), constraints, locking
    └── contract/               #   OpenAPI schema validation vs frontend expectations
```

**Bounded contexts ↔ table prefixes** (13): `plt_` platform/IAM, `org_` organization,
`fin_` finance, `tax_` tax, `prc_` procurement, `inv_` inventory, `sls_` sales,
`prd_` production, `hcm_` human capital, `prj_` project, `ai_` wisdom engine,
`wfl_` workflow/SoD, `aud_` audit. Approximately 160 core entities ≈ 190 physical
tables are catalogued in Stage 4 doc 04 (the ERD source of truth).

### 4.1 Where each future piece belongs (agent quick-map)

| Piece | Location (future) | Source of truth |
|---|---|---|
| REST endpoints | `backend/app/api/v1/<segment>/` | Stage 4 doc 05 (372 endpoints, 16 segments) |
| Posting rules / journal templates | `backend/app/domain/finance/accounting_engine/` + seeded config tables | ADR-004/006; 17-event canon (ADR-034, proposed) |
| Approval matrix / SoD | `backend/app/shared/workflow/` | ADR-008/019/020 |
| Outbox dispatcher | `backend/app/infrastructure/db/outbox/` | ADR-007 |
| LLM provider adapters | `backend/app/infrastructure/adapters/llm/` | ADR-009 |
| LangGraph workflows | `backend/app/application/ai/` (agents call application use cases) | ADR-010 |
| Migrations | `backend/migrations/versions/` | Stage 2 §1.7, Stage 4 doc 04 |
| OpenAPI artifacts | `contracts/openapi/` (generated, committed) | ADR-029 |
| Infra manifests (K8s, Terraform) | `infrastructure/` | Stage 4 doc 12 (ADR-040/041/042) |

---

## 5. Repository Hygiene Rules

1. **Do not commit**: `node_modules/`, `dist/`, `test-results/`, `playwright-report/`,
   `coverage/`, `.venv/`, `__pycache__/`, `.env*` (except `.env.example`),
   IDE folders, or any secret. Enforced by `.gitignore` at root + `frontend/`.
2. **Lockfiles are committed** (`package-lock.json` now; Python lockfile later).
   Dependency changes are their own PR class with justification.
3. **No build artifacts in the ZIP/releases** — sources + lockfiles allow reproducible
   builds (verified: `npm ci` + `npm run build` on a clean copy).
4. **Every directory must earn its existence** — real files only (see §2).
5. **Frontend QA reports** stay in `frontend/` as release history; new engineering
   documentation goes in `docs/`.
6. **The `.env.example` files contain safe placeholders only** — never real endpoints
   with credentials, never LLM keys (those live server-side, encrypted, per ADR-009).

---

## 6. Frontend → FastAPI Integration Boundary (summary)

Full conventions: `docs/api/API_INTEGRATION_GUIDELINES.md`. Key boundary facts:

- The frontend already targets the approved contract shape: `/v1` versioning, Bearer
  JWT, `Idempotency-Key` on POSTs, RFC 7807 error bodies with `AVG-*` codes,
  `Paginated<T>` responses, `VITE_API_MODE=http` switch in `frontend/.env.example`.
- `VITE_API_MODE=mock` (default) runs the in-browser demo adapter — **always clearly
  labeled as demo data**; it exists so the UI can be developed and validated before
  the backend exists, never to masquerade as integration.
- The personalization engine already ships an `HttpAdapter` bound to
  `GET/PUT iam/users/me/preferences` and `GET iam/companies/{id}/preferences` —
  the first endpoints the backend must honor for preference persistence
  (`scope: 'server'`).
- Contract gaps are REGISTERED, not improvised: see `contracts/README.md`.

---

## 7. Change Management for This Structure

- Adding a top-level directory requires an ADR + user approval (e.g. `infrastructure/`
  when deployment work starts).
- New frontend `src/` subdirectories must follow §3 groupings; exceptions justify
  themselves in the PR.
- Moving/renaming across the repo requires updating: `AGENTS.md` §4, this document,
  and any cross-references in `docs/**`. CI docs-link check (when the repo is live)
  must pass.
