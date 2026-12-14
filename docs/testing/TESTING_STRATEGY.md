# TESTING STRATEGY — Averro ERP Suite

**Sources: Stage 2 Ch. per-domain TC scenarios + 20 gate criteria, Stage 4 doc 13
(pyramid, property-based tests), Stage 5 §9 (DoD, 12 quality gates, coverage).**
This document records what exists today (verified) and what is mandatory as the
project grows. **Never report an unexecuted test as passed.**

---

## 1. Test Pyramid & Coverage Targets (Stage 4/5)

- Pyramid **70 / 20 / 10** (unit / integration / E2E).
- Coverage: **≥85% core domain, ≥75% services, ≥60% frontend** (Stage 5 gates).
- Property-based tests for financial invariants are gate criteria from the first
  accounting epic: journal balance conservation, FIFO consumption correctness, WAC
  re-convergence, effective 11% PPN, PPh 21 TER boundaries.
- **Dual code review** for critical zones: accounting engine, costing, tax, tenant
  isolation, authentication.

## 2. Frontend — Current State (VERIFIED 2026-12-14)

| Gate | Command | Result |
|---|---|---|
| Types | `npm run typecheck` | 0 errors |
| Lint | `npm run lint` | 0 errors / 6,079 stylistic warnings (tracked P3) |
| Unit | `npm run test:unit` | **185/185 pass**, 11 spec files |
| E2E | `npm run test:e2e` | **22/22 pass**, 5 spec files (Chromium) |
| Build | `npm run build` | success (~9 s, 60+ lazy chunks) |

**Unit suite map (`frontend/tests/unit/`):**
`select-system` (10 — core + both selects) · `notify` (9 — store + confirm) ·
`errors` (22 — status map, retry policy) · `format` (19 — IDR/number/date/period) ·
`format-export` (10 — size/time/WIB tz/CSV/clipboard) · `form-system` (16 — inputs,
guard, FinancialAmount, steppers) · `datatable` (11 — sorting/selection/views/virtual) ·
`personalization` (54 — color science/WCAG, schema normalization, precedence,
migrations, adapter, store lifecycle) · `hotkeys-permissions` (5) ·
`statuses-permissions` (14 — vocabulary, RBAC, registry, mock db) ·
`mock-flow` (15 — auth, P2P, O2C, posted-immutability 409, NLQ).

**E2E suite map (`frontend/tests/e2e/`):**
`auth` (5 — redirect, wrong credentials, CFO login, teardown) ·
`finance-flow` (5 — KPIs, JV register, detail+workflow+audit, COA tree, trial balance) ·
`inventory-flow` (5 — KPIs, warehouses, item search, 3D map mount, stock ledger) ·
`nlq` (4 — NLQ table+chart, chips, history, ESS 403) ·
`permissions` (3 — ESS blocked from admin/finance, profile reachable).

**Programmatic audits (ad-hoc tooling, run when touching the shell):**
`ui-audit-programmatic.mjs` (blank pages, clipping, console, dialog fit, a11y),
`multi-viewport-overflow.mjs` (1280–1536 px), `perf-audit*.mjs` (duplicate requests,
bundle), `settings-smoke.mjs` (personalization sections + persistence).

**Known test gaps (registered):** layout components, panel widgets, dashboard grid
components, settings sections (store covered; components not), `api/http.ts` axios
path, `useOptionSource`, `useResource`, `print`, `debounce`, i18n, router/App/main
(partially e2e-covered). Candidate follow-up issues — see component registry §I.

## 3. Frontend — Conventions (binding)

- Specs in `frontend/tests/unit/*.spec.ts` (Vitest + @vue/test-utils, jsdom);
  E2E in `frontend/tests/e2e/*.spec.ts` (Playwright, Chromium; mobile project off —
  responsive via breakpoints + audits).
- Shared systems (select, errors, format, notify, form, datatable, personalization,
  permissions, hotkeys, mock flows) must stay covered; a PR touching them adds specs.
- Determinism: the mock adapter is seeded deterministically (rng 20261213) — flows
  are reproducible; keep it that way when extending seeds.
- Fixtures: fictional canon companies only (PT Maju Jaya Sentosa, PT Karya Baja
  Nusantara, PT Bangun Cipta Persada, CV Sinar Tani Makmur); **no real personal data**.

## 4. Backend — Mandatory Strategy (when implementation is approved)

### 4.1 Layers
- **Unit (pytest):** domain rules pure and fast (posting rules, TER math, WAC).
- **Integration (pytest + real PostgreSQL, testcontainers):** repositories, use-case
  orchestration, **transaction semantics** — the ten mandatory transaction test
  scenarios (DB standards §12): commit, rollback, partial failure, duplicates,
  concurrency, constraint violations, isolation/locking, idempotent retry, financial
  invariants, audit consistency.
- **Contract:** OpenAPI schema validation + example conformance (ADR-029); frontend
  mock parity checks.
- **E2E (9 critical journeys, Stage 5):** login→dashboard→close cycle, P2P with
  3-way match, O2C with credit hold, posting→reversal, period close/reopen,
  payroll run→journal, tenant isolation probes, approval flows, NLQ guardrails.

### 4.2 Mandatory suites (CI gates)
1. **100-pattern cross-tenant isolation suite** — permanent CI gate (RLS on all
   paths incl. AI/BI retrieval).
2. **Permission matrix per role** (role × resource × action, zero gaps).
3. **Import-linter** boundary enforcement — CI error, blocks merge.
4. **RLS policy diff review** on every migration.
5. **Property-based invariant tests** (Hypothesis) — the five financial invariants.
6. **Golden tests:** the 17-event posting catalog with worked numbers compared
   character-by-character (after K-3 canon corrections) — living acceptance tests.
7. **Stress:** 500-parallel Class-A use case, zero deadlocks (gate #12); 1,000
   sequential journals, p95 < 40 ms, zero unbalanced; 100-parallel number
   allocation, no gaps/duplicates.
8. **Audit chain:** daily-verification job + manipulation lab (tamper detection).
9. Performance: k6 load tests (10× projected load before GA); p95 budgets per
   endpoint class (budget API < 500 ms, credit check < 2 s, ATP < 1 s, GRN < 5 s).
10. **Security:** SAST/DAST continuous; pre-GA external pentest (RLS, IAM, SoD
    bypass, audit manipulation); 12 extreme AI scenarios.

### 4.3 Test data
Isolated per test (transactional rollback or schema-per-worker), self-cleaning,
synthetic Indonesian canon data; masked production snapshots only in the
migration-test pipeline (never preview environments — synthetic data only, S2 §9.7).

## 5. Bug Triage & Regression

- Severity S1–S4 (S1 = financial integrity/security/tenant isolation → hotfix path
  with retroactive issue).
- Every fix: regression test first (failing), then fix, then full gates.
- Release regression = full frontend gate sequence + backend suites applicable to
  the change (`docs/release/RELEASE_CHECKLIST.md`).

## 6. CI Wiring

`.github/workflows/frontend-ci.yml` (included): `npm ci` → typecheck → lint →
unit → build; separate E2E job (browser cache). Backend jobs (uv, ruff, mypy,
pytest incl. testcontainers, import-linter, alembic checks) append at backend
kickoff — insertion points documented in the workflow file.
