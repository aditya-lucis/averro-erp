# CODING STANDARDS — Averro ERP Suite

**Binding for all code (frontend today, backend when implementation is approved).
Source: engineering constitution Part D, refined against the approved stack.
Violations block review; "it works" is not an acceptance criterion.**

---

## 1. No Spaghetti Code — Prohibited patterns

- Unstructured business logic; random code placement ("wherever it compiles").
- Excessive nesting (>3 levels requires restructure: early returns, extraction).
- Large procedural functions (a function that needs scrolling to read is a smell;
  extract cohesive steps).
- Tightly coupled modules (see dependency rules, AGENTS.md §4.2).
- Uncontrolled global state (frontend: only Pinia stores + documented singletons
  like `theme/apply.ts`; backend: dependency-injected services only).
- Circular dependencies (build tooling and review must catch them).
- Duplicated business logic (search codebase + registry first — §4).
- Hidden side effects (a component/composable that mutates documents, storage, or
  global state without it being its documented single purpose).
- Unnecessary abstraction layers (Averro values boring, direct code).

**Required:** clear separation of responsibilities; each file/section states its job;
data flow is traceable.

## 2. No God Classes

- A class/module with unrelated methods is rejected at review.
- Every class has one stated responsibility; apply SRP, DIP, ISP, OCP (Liskov where
  applicable).
- Prefer composition when it clarifies (the Vue codebase already follows this:
  `select/core.ts` composes into both selects; use cases compose domain services).
- Frontend equivalent: a component does presentation; business rules do NOT live in
  components (see §6).

## 3. No God Files

- Do not accumulate unrelated classes/functions/interfaces/utilities in one file.
- Organize by domain and cohesion (mirror `src/` structure); keep files navigable.
- Also prohibited: meaningless micro-files (a file per constant) — the goal is
  **maintainable cohesion**, not arbitrary size limits.

## 4. No Duplicate Implementations

Before implementing ANY utility/service/component/domain operation:

1. Search the existing codebase (frontend `src/`, future backend `app/`).
2. Search `docs/components/COMPONENT_REGISTRY.md`.
3. Search related domain modules.
4. Reuse if suitable; extend carefully if close; only then create new — following
   the new-shared-component checklist (registry §H).

**Centralized systems are non-negotiable** (AGENTS.md §5 table): Select System,
Notification System, Confirm System, API client, financial formatting, date/time
formatting (WIB-aware), status components, DataTable, Form System + `useFormGuard`,
Theme Engine, permission utilities + personalization engine. Module-local duplicates
require a written functional justification in the PR.

## 5. Strong Type Safety

**TypeScript (frontend):**
- `tsconfig` strict; explicit types on all public interfaces (props, emits, exported
  functions).
- External input validated with Zod at boundaries (personalization schema is the
  reference implementation: every leaf `.catch()`).
- `any` only with a comment justifying why and a TODO to remove; unsafe `as` casts
  to bypass errors are prohibited.
- Discriminated unions for state machines (see `constants/statuses.ts`).

**Python (backend, when it exists):**
- Type hints everywhere; mypy --strict clean.
- Pydantic v2 models at every system boundary; validated external input.
- Clear domain models; static analysis in CI (ruff + mypy + import-linter).

**API contracts:** typed end-to-end — frontend `api/types.ts` today; OpenAPI-generated
types when the backend exists (ADR-029). Decimals travel as strings in JSON.

## 6. Clean Architecture & Domain Boundaries

Layer separation (one-way): presentation → application orchestration → domain →
infrastructure. Concretely:

- **No business rules in Vue components.** Components render state and emit events;
  rules live in domain config, composables/services, and (later) backend use cases.
  The frontend's rule is *contract honesty*: statuses, tolerances, and totals shown
  must come from configuration/API, never locally re-invented as authority.
- **No database queries in unrelated route handlers** (future backend): routers
  validate and delegate; use cases orchestrate repositories.
- **Domain logic never couples directly to AI providers**: behind the provider
  abstraction (ADR-009); agents call application use cases under the user's identity.
- **Cross-module frontend access** only via the document registry, shared systems,
  or events — never another module's internals.
- Respect the 13 bounded contexts and their dependency direction (Stage 2 §10.6);
  boundary violations are CI errors, not warnings.

## 7. Readability & Maintainability

- Descriptive naming (no `data2`, `handleThing`, single-letter exports).
- Small, focused functions; each does one thing visibly.
- Explicit dependencies (props/injected services — no reaching into another layer's
  internals).
- Meaningful error handling: user-safe messages via `utils/errors.ts`; developer
  diagnostics via correlation ids; **never expose internals**.
- Consistent formatting (ESLint is the arbiter; run `--fix` before review).
- Useful documentation: complex algorithms get a why-comment, not a what-comment;
  public APIs get usage examples (registry format).
- Tests for critical behavior — untested financial logic does not ship.

## 8. Frontend-Specific Standards

1. **Vue 3 `<script setup>` + Composition API** only; no Options API in new code.
2. **Design tokens only** — no hardcoded colors, no one-off font sizes; theme engine
   owns presentation state (`theme/apply.ts` is the only mutator).
3. **i18n complete** — every user-visible string via vue-i18n keys, ID + EN
   dictionaries updated together; Indonesian number/date conventions only through
   `utils/format.ts`.
4. **a11y**: label wiring via `useId` (not `Math.random()` — known defect #6 in the
   registry), keyboard operability, `aria-*` states; Headless UI for complex widgets.
5. **Async via TanStack Query** for server state; Pinia for client state; no
   ad-hoc `setInterval` fetching.
6. **Permission-gated UI** via route `meta.permission` + `usePermission` —
   authorization is UX affordance only; the backend is the boundary.
7. **Mock honesty**: mock-mode data is always labeled DEMO; no fabricated metrics —
   dashboards show API data or honest empty states.
8. **Files**: PascalCase components, camelCase modules, one component per file;
   page components only under `modules/*/pages/` or `views/`.

## 9. Backend-Specific Standards (when implementation is approved)

1. Transaction rules: `docs/database/DATABASE_TRANSACTION_STANDARDS.md` — mandatory.
2. Naming: snake_case modules, PascalCase classes; use cases verb-noun
   (`PostSalesInvoice`); one use case = one transaction boundary.
3. Errors: RFC 7807 + unified `AVG-*` catalog (ADR-024); no stack/internal leaks.
4. Financial math: Python `Decimal` + DB `NUMERIC` only; unit-prices to 6 dp;
   never float.
5. Repository pattern with tenant filtering; no raw SQL outside reviewed,
   tenant-safe helpers.
6. Effective-dated configuration over code for all tax/regulatory parameters
   (PPN, PPh, BPJS, severance tables) — versioned + audited.

## 10. Prohibited — Summary Card (print this)

| Never | Instead |
|---|---|
| Code before plan + issue | GITHUB_WORKFLOW steps 1–4 |
| New searchable select / toast / dialog / table / form / formatter | Registry systems (§4) |
| Hardcoded color / magic threshold / locale hack | Design tokens / effective-dated config / `utils/format` |
| Business rules in components; queries in route handlers | Domain layer / use cases |
| `any`, unsafe casts, Zod-less boundaries | Strict types + validation |
| Float money math | `NUMERIC`/`Decimal`; frontend formats, backend computes |
| Duplicate business logic | Reuse/extend first (checklist §4) |
| Bypassing approval, SoD, period locks, tenant isolation, Accounting Engine | Never — P0 defect, no "temporary" bypasses |
| Partial transactions, hidden commits, swallowed exceptions, blind retries | DB standards §4, §7, §14 |
| External/LLM calls inside a DB transaction | Outbox/saga (DB standards §10) |
| Raw SQL crossing tenants; manual prod schema changes | RLS-scoped repos; Alembic only |
| Secrets in code/logs; LLM keys in frontend | Encrypted server-side (ADR-009/041) |
| Fabricated test results / metrics / "documentation read" | Verify, execute, then report |
| Mock data presented as real | Keep DEMO labeling honest |
| Unrequested scope changes | Stop → re-plan → re-approve |
