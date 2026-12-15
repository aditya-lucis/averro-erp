# AGENTS.md — Averro ERP Suite Engineering Constitution

> **This file is the canonical source of truth for all AI Coding Agents and human engineers
> working on the Averro ERP project.** Agent-specific instruction files (`CLAUDE.md`,
> `.github/copilot-instructions.md`) are thin adapters that reference this document —
> they must never restate or contradict it. If any document conflicts with this file,
> this file wins for engineering process; approved ADRs win for architecture.

**Product:** Averro ERP Suite — *"Where Wisdom Drives Business"*
**Package version:** Fullstack Foundation v1.0.0 (2026-12-14)
**Status of this package:** Approved frontend + engineering foundation, plus a
**backend foundation scaffold** — FastAPI composition root, layered package skeleton,
RFC 7807 + `AVG-*` error catalog, health/readiness, tenant-context plumbing, async DB
session layer, Alembic baseline, and backend CI (Issue #1 / PR #5).
**No ERP domain, database schema, or committed OpenAPI contract exists yet.**

---

## 1. What Is Averro?

Averro ERP Suite is a multi-tenant, Indonesian-market SaaS ERP for mid-sized businesses
(annual revenue Rp 10–500 miliar), positioned as an Oracle NetSuite alternative with
automated Indonesian tax compliance (Coretax/e-Faktur, e-Bupot, PPh 21 TER, BPJS) and a
provider-agnostic AI layer (Wisdom Engine). It comprises **8 functional ERP modules**
plus the Wisdom Engine and platform administration:

| # | Module | Bounded contexts (Stage 1–4) |
|---|--------|------------------------------|
| 1 | **Averro Finance** (FIN) | Finance & Accounting; Tax & Compliance |
| 2 | **Averro Procurement** (PRC) | Procurement |
| 3 | **Averro Inventory** (INV) | Inventory |
| 4 | **Averro Sales & CRM** (SLS) | Sales & CRM |
| 5 | **Averro Production** (PRD) | Production |
| 6 | **Averro Human Capital** (HCM) | Human Capital |
| 7 | **Averro Project** (PRJ) | Project |
| 8 | **Averro Business Intelligence** (BI) | BI (read-only analytics) |
| — | Wisdom Engine | AI context (cross-module, provider-agnostic) |
| — | Platform | IAM, Organization, Workflow, Audit (shared kernels) |

Business cycles: Order-to-Cash (SLS→INV→FIN), Procure-to-Pay (PRC→INV→FIN),
Plan-to-Produce (PRD→INV→FIN), Hire-to-Retire (HCM→FIN), Record-to-Report (FIN→BI).

**Authority hierarchy for documentation** (Stage 1 §2.3):
`latest technical instruction > approved blueprint stage (later supersedes earlier via ADR) > business proposal`.
Every requirement carries a status marker: `[DITETAPKAN]` (decided — binding),
`[REKOMENDASI]` (recommended), `[ASUMSI]` (assumption — must confirm),
`[NEEDS VALIDATION]` (external fact — must verify). **Preserve these markers into
implementation tickets.** See `docs/architecture/DOCUMENTATION_TRACEABILITY.md` for the
requirement-to-source map.

---

## 2. Approved Architecture — Non-Negotiable

1. **Modular Monolith** (ADR-001). One FastAPI application, one PostgreSQL database,
   13 bounded contexts with table prefixes (`plt_ org_ fin_ tax_ prc_ inv_ sls_ prd_ hcm_
   prj_ ai_ wfl_ aud_`). **No microservices.** Service extraction is a possible *future*
   option along the application-service + outbox seam — never assume it.
2. **Layered, one-way dependencies** (Stage 1 §7.1):
   `API (FastAPI routers — validation, authn, idempotency; NO business logic)`
   → `Application (use cases — own the transaction boundary)`
   → `Domain (pure entities/rules — framework-free)`
   → `Infrastructure (SQLAlchemy repositories, adapters, workers)`.
   Enforced in CI with **import-linter**; boundary violations block merge.
3. **Cross-module communication is restricted to exactly two legal paths** (Stage 2 §10.6):
   (a) the owning module's application service, (b) transactional outbox events.
   **Never** read or write another module's tables; no cross-domain foreign keys
   (loose `source_doc_type + source_doc_id` references only); "one document, one owner".
4. **Accounting Engine is the sole writer of the General Ledger** (ADR-004, BR-AE-01).
   All financial postings go through `post(instruction)` / `reverse(journal_id, reason)`.
   Idempotent by construction on
   `(company, source_doc_type, source_doc_id, event_type, book)`.
5. **Multi-tenancy** (ADR-002): shared schema + `tenant_id uuid NOT NULL` + PostgreSQL
   Row-Level Security `USING (tenant_id = current_setting('averro.tenant_id')::uuid)`,
   set per transaction from **verified JWT claims** (`SET LOCAL`), never request
   parameters. Fail-closed: queries without tenant context must error, not return
   empty results (BR-MT-03). 100-pattern isolation suite is a permanent CI gate.
6. **Consistency classes** (Stage 2 §10.1): **Class A** synchronous-atomic (all financial
   posting: document status + journal + stock ledger + outbox in ONE transaction);
   **Class B** eventually consistent (transactional outbox, ADR-007); **Class C** heavy
   async jobs (workers, Class-A sub-transactions inside). Wrong class choice = P1 defect.
7. **Frontend**: Vue 3 SPA (`<script setup>`), TypeScript, Tailwind CSS 4, Pinia,
   Vue Router, TanStack Query, Zod, vue-i18n (Bahasa Indonesia first — ADR-026).
   Frontend talks to the backend **exclusively via the versioned REST API** — never the DB.

### 2.1 The 11 Critical Business Rules (Stage 1 §3.3)

These are the product's constitution. Violating any of them is a P0 defect:

1. Every financially impactful transaction produces consistent, controlled, auditable
   accounting impact.
2. Journals always balance (tolerance Rp 0); posting is atomic, idempotent, traceable.
3. No posting to Hard-Closed periods; Soft-Closed requires special permission.
4. Posted documents are immutable; corrections only via reversal/adjustment.
5. Period reopening needs permission + reason + approval + audit.
6. Segregation of Duties: requester ≠ approver (and the 6 minimum conflict pairs,
   Stage 2 §8.1.1).
7. Three-Way Matching (PO × GRN × Vendor Bill) before liability is recorded.
8. No negative stock unless explicit per-item/warehouse policy.
9. Duplicate supplier invoice / double payment detection on by default.
10. Absolute tenant isolation — no path (including AI) may cross tenants.
11. AI never bypasses business rules — human-in-the-loop for financial actions (BR-SOD-06).

**Backend + database enforce these; the frontend only reflects them.** Never weaken a
control to smooth a UI workflow. Never rely on frontend checks as enforcement.

---

## 3. Approved Technology Stack

| Layer | Approved choice | ADR / Source |
|---|---|---|
| Frontend framework | Vue 3.5 `<script setup>` + TypeScript (strict) | ADR-011 |
| Build | Vite | ADR-011 |
| Styling | Tailwind CSS 4 (CSS-first `@theme`, design tokens; **no hardcoded colors**) | ADR-011 |
| State | Pinia + TanStack Vue Query + Zod | Stage 4 §3.1 |
| Routing | Vue Router (guards; permission `meta`) | Stage 4 doc 03 |
| i18n | vue-i18n, **Bahasa Indonesia first** | ADR-026 |
| Backend | Python 3.12+ + FastAPI + Pydantic v2 | ADR-012 |
| ORM / migrations | SQLAlchemy 2.x (async API tier / sync workers — ADR-022) + Alembic | ADR-012/022 |
| Database | PostgreSQL 16+ (target 18; UUIDv7 app-generated on ≤17) | Stage 2 §11.4 |
| Cache / queue | Redis (cache, lock, rate limit) + Celery (5 canonical queues, ADR-021) | Stage 4 |
| AI orchestration | LangChain + LangGraph 1.0, provider-agnostic LLM adapters | ADR-009/010 |
| LLM providers | OpenAI-compatible, Anthropic, Google Gemini, Z.ai/GLM, DeepSeek, self-hosted (Ollama) | ADR-009 |
| 3D | Three.js — warehouse spatial visualization ONLY (lazy-loaded; never for tables/forms/dashboards) | ADR-014 |
| Testing | Vitest + @vue/test-utils (frontend unit), Playwright (E2E); pytest (backend, future) | Stage 5 §9 |
| Code quality | vue-tsc, ESLint (flat config); ruff + mypy (backend, when it exists) | docs/engineering/TOOLCHAIN.md |

Do not substitute tools because they are fashionable. Any stack change requires a new ADR.

---

## 4. Repository Structure

```
averro-erp-suite/
├── AGENTS.md                  ← YOU ARE HERE — the constitution
├── README.md                  ← quickstart & map
├── CLAUDE.md                  ← adapter (references AGENTS.md)
├── .github/
│   ├── copilot-instructions.md
│   └── workflows/                  ← frontend-ci.yml + backend-ci.yml (both validated)
├── frontend/                  ← the approved Vue 3 application
│   ├── src/                   240 files — see frontend/docs/ & registry
│   ├── tests/unit/            11 spec files, 185 tests (Vitest)
│   ├── tests/e2e/             5 spec files, 22 journeys (Playwright)
│   ├── docs/                  8 implementation documents
│   ├── package.json + package-lock.json
│   └── .env.example           safe placeholders only
├── backend/                   ← FastAPI foundation scaffold (Issue #1 / PR #5)
│   ├── app/{api,application,domain,infrastructure,shared}/…  (no ERP domain yet)
│   ├── migrations/            Alembic (baseline 0001; ERP schema not started)
│   ├── tests/                 pytest — 10 tests (health, correlation, errors, CORS)
│   └── pyproject.toml + uv.lock
├── contracts/                 ← API contract boundary (OpenAPI served at runtime; artifact pending)
├── docs/                      ← engineering documentation (this package)
│   ├── architecture/          SYSTEM_OVERVIEW, PROJECT_STRUCTURE, DOCUMENTATION_TRACEABILITY
│   ├── engineering/          TOOLCHAIN, GITHUB_WORKFLOW
│   ├── standards/            CODING_STANDARDS
│   ├── database/             DATABASE_TRANSACTION_STANDARDS
│   ├── components/          COMPONENT_REGISTRY
│   ├── decisions/           ADR-TEMPLATE, ADR-REGISTER (approved vs proposed)
│   ├── modules/             MODULE_OVERVIEW (8 modules + Wisdom + Admin)
│   ├── api/                 API_INTEGRATION_GUIDELINES
│   ├── security/            SECURITY_BASELINE
│   ├── testing/             TESTING_STRATEGY
│   └── release/             RELEASE_CHECKLIST
└── AVERRO_PACKAGE_VALIDATION_REPORT.md
```

**Backend layout** (per `docs/architecture/PROJECT_STRUCTURE.md` §4): the foundation
scaffold is real — `backend/app/{api,application,domain,infrastructure,shared}/…` with
`backend/migrations/` (Alembic baseline). Domain packages matching the 13 bounded
contexts arrive with their first ERP feature. **Directories still earn their existence**
— no empty placeholder trees.

### 4.1 Naming Conventions

- **Vue files**: `PascalCase.vue` (components), `camelCase.ts` (composables `useX.ts`,
  utils, services). Pages live under `src/modules/<module>/pages/`.
- **Backend** (future): `snake_case` modules/files, `PascalCase` classes,
  verb-noun use cases (`PostSalesInvoice`, `CloseAccountingPeriod`).
- **Database**: `snake_case`; table names prefixed by bounded context
  (`fin_journal_line`, `inv_cost_layer`); `tenant_id` first component of composite
  indexes; `created_at/updated_at timestamptz UTC` + `created_by/updated_by/version`.
- **Permissions**: `<module>.<resource>.<action>` (e.g. `finance.journal.approve`),
  wildcards `*`/`**` supported; catalog in `frontend/src/constants/permissions.ts`
  until the backend owns it.
- **Documents**: `PFX-YYYYMM-NNNN` per (tenant, legal entity, doc type) — sequence
  with `SELECT FOR UPDATE`; cancellation never frees a number (BR-ORG-04).
  Faktur Pajak numbers come from DJP/Coretax, always separate.
- **Events**: `<domain>.<aggregate>.<action>` (e.g. `fin.ar_invoice.posted`);
  catalog ADR-044 (proposed — ratify before implementing).
- **IDs**: see `docs/database/DATABASE_TRANSACTION_STANDARDS.md`.

### 4.2 Dependency Rules

- `frontend/src/api/` is the **only** layer allowed to originate HTTP calls.
  Components/stores never import axios directly.
- Frontend domain config (`src/modules/*/config.ts`) declares document types;
  generic pages (List/Form/Detail) are config-driven — bespoke pages only when a
  screen is not expressible as a document type.
- No circular imports. No module may import another **business** module's internals;
  cross-module needs go through the document registry, shared components, or events.
- Every new dependency requires justification in the PR (weight, license, need).

---

## 5. Reusable Components — Mandatory Reuse

**Rule: if a reusable component/service exists, you MUST inspect and reuse it before
creating any parallel implementation.** The complete inventory with props, events,
slots, and testing status lives in `docs/components/COMPONENT_REGISTRY.md`. Summary of
the centralized systems:

| Need | Use the centralized system | Never |
|---|---|---|
| Searchable/grouped/remote/creatable selects | `ui/SearchSelect.vue`, `ui/MultiSelect.vue`, `ui/select/core.ts` | hand-rolled `<select>` + filter logic |
| Notifications & confirmations | `services/notify.ts` + `ToastHost`/`ConfirmHost` | `window.alert`/`window.confirm`, ad-hoc toasts |
| Money display | `domain/FinancialAmount.vue` + `utils/format.formatIDR` | `toLocaleString` inline, string concat |
| Any table/list | `data/DataTable.vue` (+ `Pagination`) | bespoke `<table>` markup |
| Any form | `FormField` + typed inputs (`MoneyInput`, `DatePicker`, …) + `useFormGuard` | manual label/error wiring, native date inputs |
| Dates/numbers/IDR formatting | `utils/format.ts` | locale hacks, own formatters |
| Errors | `utils/errors.ts` (`describeError`, `mapFieldErrors`, `isRetryable`) | raw `err.message` rendering |
| API calls | `src/api/` facade (`api.get/post/...`) | direct axios/fetch |
| Status pills | `ui/StatusBadge.vue` + `constants/statuses.ts` | per-module status colors |
| Permissions in UI | `composables/usePermission.ts`, route `meta.permission` | own permission checks |
| Theme/colors | `theme/` engine + CSS variables | hardcoded hex colors |
| User preferences | `personalization/` store | direct `localStorage` writes |
| Unsaved-changes guard | `composables/useFormGuard.ts` | manual `beforeunload` |
| Keyboard shortcuts | `composables/useHotkeys.ts` | manual `addEventListener` |
| Charts | `components/charts/` (Chart.js wrappers) | new chart libraries |
| Export/print/clipboard | `utils/export.ts`, `utils/print.ts`, `utils/clipboard.ts` | inline Blob hacks |

**Introducing a new shared component** requires: (1) why existing ones are insufficient,
(2) its reusable API proposal, (3) agreed ownership/location, (4) tests, (5) registry
update in `docs/components/COMPONENT_REGISTRY.md`, (6) usage documentation. Module-local
duplicates are permitted only with a documented functional justification.

---

## 6. Plan-First, Issue-First — Absolute Rule

> **No implementation code before (1) an implementation plan and (2) a GitHub Issue.**
> This applies to features, bug fixes, refactoring, database changes, API changes,
> infrastructure, security, UI, and performance work. Documentation-only changes may
> use a lighter flow but still get an issue when they affect approved architecture.

### STEP 1 — Understand
Read the request; identify affected modules; read the relevant source documents
(see traceability matrix); inspect existing implementation; search the component
registry for reusable parts; identify dependencies and regression risks. **Do not code.**

### STEP 2 — Plan
Every plan states: objective; business requirement (with source-doc ID); technical
requirement; affected modules/files; components to reuse; new components needed;
API changes; database changes; **transaction boundary and consistency class (A/B/C)**;
security implications; test strategy; acceptance criteria; risks; dependencies;
complexity estimate.

### STEP 3 — Create the GitHub Issue
Before implementation. The issue template (labels, required sections — background,
problem, proposed solution, scope/out-of-scope, DB & transaction impact, security,
acceptance criteria, tests, DoD) lives in `docs/engineering/GITHUB_WORKFLOW.md`.
Use `gh` CLI when authenticated. **Never fabricate issue creation.** If GitHub is
unavailable or unauthenticated: prepare the full issue draft, say what access is
missing, and wait.

### STEP 4 — Present and Get Approval
Present plan summary, issue link/number, expected file changes, risks, DB impact and
transaction strategy, test strategy. **Wait for explicit user approval.**

### STEP 5 — Implement the Approved Scope Only
No unrelated changes. If implementation reveals a significant scope/architecture
change: **stop, update the plan and issue, request approval again.**

### STEP 6 — Validate
Run and truthfully report: `npm run typecheck`, `npm run lint`, `npm run test:unit`,
`npm run test:e2e` (frontend); backend equivalents when backend exists (pytest
incl. real-PostgreSQL transaction tests). **Never report a test you did not execute.**

### STEP 7 — Close the Loop
Summarize changes, files, issue reference, tests executed + results, known
limitations, documentation updates, follow-ups. Update the issue with the outcome.
Do not close it until acceptance criteria and DoD are met.

---

## 7. Coding Standards (summary — full text in `docs/standards/CODING_STANDARDS.md`)

**Prohibited:** spaghetti logic (deep nesting, giant procedural functions, hidden side
effects); God classes (unrelated responsibilities in one class); God files (unrelated
exports in one file); duplicated implementations (search codebase + registry + related
modules first); careless `any` / unsafe type assertions; business rules inside Vue
components; DB queries in route handlers; domain logic coupled to LLM providers;
uncontrolled global state; circular dependencies.

**Required:** TypeScript strictness; explicit types on public interfaces; validated
external input (Zod frontend / Pydantic backend); Python type hints; SRP/DIP/ISP/OCP;
composition over inheritance where clearer; descriptive naming; small focused
functions; explicit dependencies; meaningful error handling; consistent formatting;
tests for critical behavior. **No hardcoded colors or raw hex in components — use the
theme design tokens.** **No magic numbers for business thresholds — they come from
effective-dated configuration.**

---

## 8. Database Rules (summary — full text in `docs/database/DATABASE_TRANSACTION_STANDARDS.md`)

> **DATABASE TRANSACTIONS ARE MANDATORY for every operation requiring atomicity,
> consistency, or coordinated persistence.** Multi-step business operations without a
> documented consistency strategy are prohibited.

- **Transaction boundary ownership**: the application use case owns the transaction.
  Repositories join the supplied session and never commit independently.
- **Commit/rollback**: explicit; commit only after all operations succeed; rollback
  on failure; propagate exceptions; never swallow a DB error and continue; never
  report success before commit. Use context-managed transaction scopes.
- **Isolation & locking**: READ COMMITTED default (never assume it protects invariants);
  `SELECT FOR UPDATE` on Class-A paths following the **canonical lock order** (ADR-019):
  `tenant → period → journal sequence → source document → stock (item, warehouse, id)`;
  DB lock timeout 5 s; ≤3 retries with exponential backoff; **500-parallel zero-deadlock
  stress test** is a gate criterion. No external HTTP/LLM calls while holding DB locks.
- **Financial integrity**: `NUMERIC` only (18,2 money; 20,6 prices; 18,6 quantities;
  18,8 rates) — **floating point for money is forbidden**; debit=credit enforced by
  constraint trigger at commit; posted journals immutable (reversal only); period
  gates; Idempotency-Key on financial mutations (TTL 72 h, ADR-025).
- **Idempotency**: retries must carry the same identity (Idempotency-Key + the
  5-component journal unique constraint); a retry that creates new identity is a
  production-class bug.
- **Migrations**: Alembic only, expand–contract, forward-tested rollback, RLS active
  from first migration, dedicated migration account never used at runtime.
- **Multi-tenant safety**: every query respects the authenticated tenant context; RLS
  as final layer; never bypass with table-owner or `BYPASSRLS` roles.
- **Transaction review checklist** (mandatory for every PR touching DB writes) and the
  ten mandatory transaction-test scenarios are in the database standards doc.
- **External/AI operations never hold a DB transaction open** — use outbox/saga
  patterns; PostgreSQL cannot roll back an external API call or an LLM response.

---

## 9. API Rules (summary — full text in `docs/api/API_INTEGRATION_GUIDELINES.md`)

- API is the **only** frontend↔backend contract; OpenAPI is the single contract
  source (ADR-029) with 6-month deprecation policy; versioned `/v1` path segments.
- Auth: Bearer JWT (EdDSA/RS256, `kid` rotation); access ≤15 min; refresh rotation
  with theft detection; API keys for M2M (OAuth2 client-credentials, ADR-031).
- **Idempotency-Key mandatory for all mutating endpoints** (financial mutations
  especially); RFC 7807 problem-details errors with the unified `AVG-*` code catalog
  (ADR-024); decimals as strings in JSON payloads.
- Pagination: dual offset/cursor with explicit limits; filter/sort allowlists;
  ETag/If-Match for concurrency. Rate limits: 60/user/min, 600/tenant/min.
- The frontend **must not invent backend contracts**: consume the OpenAPI spec; a
  missing contract is a documented gap (see `contracts/README.md` gap register),
  never an invented endpoint. The in-browser mock adapter (`frontend/src/api/mock/`)
  mirrors the approved conventions and is clearly labeled DEMO.
- Frontend retry policy: only idempotent GETs auto-retry (network/429/5xx, bounded);
  **never auto-retry POST/PATCH/PUT/DELETE** — financial mutations must not repeat.

---

## 10. Security Rules (summary — full text in `docs/security/SECURITY_BASELINE.md`)

- Authorization enforced at backend boundaries; frontend permission gating is UX only.
- Never trust `tenant_id` from the client; RLS + verified JWT claims.
- Never expose secrets/LLM API keys in frontend code; AI keys are AES-256-encrypted
  server-side and never echoed back to the UI (ADR-009).
- Passwords per NIST SP 800-63B (Argon2id), MFA for financially risky roles.
- Input validation at every boundary; safe file handling; rate limiting.
- UU PDP (27/2022) compliance: data residency Indonesia (Jakarta region), personal
  data encrypted (AES-256 at rest, TLS 1.3 in transit), masking in logs.
- Audit trail is append-only, hash-chained per tenant (ADR-028), never pruned.
- Error responses must never leak stack traces, SQL, tokens, or internals
  (already implemented in `utils/errors.ts` — keep it that way).
- Superadmin break-glass: four-eyes, time-boxed, read-only, audited.

---

## 11. AI / Wisdom Engine Governance (ADR-009/010; Stage 2 §8, Stage 4 doc 10)

- AI is **always an ordinary requester** — it never approves anything
  (BR-SOD-06, human-in-the-loop is absolute).
- AI can never: post journals directly (Accounting Engine monopoly), bypass
  approvals/RBAC/period controls, alter immutable records, invent financial/tax data,
  cross tenants, or execute destructive operations.
- AI-triggered mutations must use the **same validated application use cases**,
  authorization, idempotency, and transaction boundaries as ordinary requests —
  never direct DB writes.
- Provider-agnostic architecture: adapters + capability matrix + model router +
  fallback chains; administrators configure providers/models/quotas via the AI admin
  UI (18 versioned capabilities, Stage 4); adding a provider = writing an adapter.
- RAG/NLQ must filter `tenant_id` + user permissions at the query level; NLQ only
  through the registered semantic layer (no free SQL).
- AI is never the single path of a core feature (graceful degradation, P5).

---

## 12. Testing Requirements (summary — full text in `docs/testing/TESTING_STRATEGY.md`)

- Test pyramid 70/20/10 (unit/integration/E2E). Coverage targets: ≥85% core domain,
  ≥75% services, ≥60% frontend (Stage 5 §9).
- **Frontend today** (all commands must be green before any merge):
  - `npm run typecheck` — vue-tsc strict, 0 errors required
  - `npm run lint` — ESLint, 0 errors required (warnings tracked, currently stylistic)
  - `npm run test:unit` — Vitest: **185 tests / 11 files** (2026-12-14 run: all pass)
  - `npm run test:e2e` — Playwright/Chromium: **22 journeys / 5 files** (all pass)
  - `npm run build` — production build must succeed
- **Backend today** (foundation only — `.github/workflows/backend-ci.yml`):
  - `uv run ruff check .` + `uv run ruff format --check .` — 0 issues
  - `uv run mypy app` — strict mode, 0 errors
  - `uv run lint-imports` — layer contracts kept (api → application → infrastructure → domain)
  - `uv run pytest` — 10 tests (health, correlation id, RFC 7807 errors, CORS)
  - `uv run alembic upgrade head` / `downgrade base` — baseline verified in CI
- Property-based tests for financial invariants (journal balance, FIFO consumption,
  WAC convergence, effective 11% VAT, PPh 21 TER) are gate criteria once backend ERPs land.
- Real-PostgreSQL integration tests are **mandatory** for transaction, locking,
  isolation, RLS, and constraint behavior — mocks/SQLite are insufficient (Stage 2 TC-INT).
- Every critical transactional use case needs tests for: commit, rollback,
  partial failure, duplicates, concurrency, constraint violations, idempotent retry,
  financial invariants, audit consistency (10 scenarios).
- CI (`​.github/workflows/frontend-ci.yml`) runs the frontend gates on every PR.
- **Never claim a test passed that was not executed.**

---

## 13. Git & GitHub Workflow (full text in `docs/engineering/GITHUB_WORKFLOW.md`)

- GitHub is the central work-tracking system. Every implementation task has an issue
  **before** code. Link issues ↔ commits (`Fixes #N`) ↔ PRs.
- Verify `gh auth status` before GitHub operations; **never assume or fabricate
  authenticated access**; never report an issue/PR as created that was not.
- Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`); small,
  focused PRs; dual review for critical zones (accounting engine, costing, tax,
  tenant isolation, authentication).
- Labels: `feature bug refactor security database frontend backend architecture
  documentation` + `priority-critical|high|medium|low` (plus repo conventions).
- CI must pass before merge; no self-merge of critical-zone PRs.

---

## 14. Definition of Done (Stage 5 §9)

A story/task is done ONLY when **all** of the following hold:

1. Acceptance criteria verified.
2. Business rules tested — **including failure cases**.
3. Transaction integrity: atomic, idempotent, recovery tested (where data is touched).
4. Code review completed (dual review in critical zones).
5. Unit/integration/E2E tests per zone, executed and green.
6. Audit and permission enforcement verified.
7. Migrations tested (up **and** down) where schema changed.
8. Documentation updated (registry, ADRs, module docs when affected).
9. Observability appropriate to the change.
10. Deployment via pipeline only — no manual production changes.

**"The UI and API exist" is NOT done.** Frontend-only items: gates in §12 green,
registry/docs updated, no new lint errors, e2e journeys still pass.

---

## 15. Prohibited Engineering Practices

- Coding before plan + issue + approval.
- Scope expansion without re-approval.
- Duplicating existing components/utilities.
- Hardcoded colors, magic business thresholds, or locale hacks.
- Business rules in Vue components; DB queries in route handlers.
- Floating-point money arithmetic (frontend display formatting is fine; authoritative
  calculations are backend `NUMERIC`).
- Bypassing approval workflows, SoD, period locks, tenant isolation, or the
  Accounting Engine — **never "temporarily"**.
- Partial database transactions; hidden commits; swallowed exceptions; blind retries
  of non-idempotent operations; external calls inside open transactions.
- Raw SQL bypassing tenant isolation; manual production schema changes outside Alembic.
- `console.log` with sensitive data; secrets in code; `any` to silence errors.
- Fabricated test results, invented metrics, or claiming documentation was read when
  it was not. Distinguish **verified / inferred / proposed / pending** in every report.
- Presenting mock data as real backend data. The mock adapter must stay labeled DEMO.

---

## 16. Current State of This Package (honest baseline)

| Area | Status |
|---|---|
| Frontend (8 modules + Wisdom + Admin + personalization engine) | Implemented, approved; all gates green 2026-12-14 (typecheck 0 err, lint 0 err, unit 185/185, e2e 22/22, build OK) |
| Backend foundation scaffold (FastAPI app, config, `AVG-*` errors, health/readiness, tenant context, DB session) | Scaffolded — Issue #1 / PR #5; gates green 2026-12-15 (ruff 0, mypy 0, lint-imports 2 kept, pytest 10/10, Alembic baseline up/down) |
| Backend ERP domain (finance, inventory, procurement, …) | **Not started** — bounded-context packages arrive with their first feature |
| Database schema/migrations | **Baseline only** — Alembic no-op revision `0001`; ERP schema (≈160 entities) not started |
| API contracts (OpenAPI) | **Runtime only** — `/api/v1/openapi.json` served; committed artifact + schema-diff CI pending (`contracts/README.md`) |
| CI/CD | `frontend-ci.yml` + `backend-ci.yml` both validated on PRs; full pipeline defined in TOOLCHAIN.md |
| Open governance items | 8 ADRs Proposed (ADR-015, 034–039, 044); Stage-6 conditions K-1..K-7; open decisions UD-01..UD-17 — see `docs/decisions/ADR-REGISTER.md` |

**When you start ERP backend work**: read `docs/architecture/PROJECT_STRUCTURE.md`,
`docs/database/DATABASE_TRANSACTION_STANDARDS.md`, and `docs/api/API_INTEGRATION_GUIDELINES.md`
first, then follow §6 of this file (plan → issue → approval → implement). The foundation
in `backend/` is the place to extend — do not restructure it without an ADR.

---

*Constitution version 1.0.1 — 2026-12-15 (baseline sync after the backend foundation;
user-approved). Changes to this file require an ADR-class decision and user approval.*
