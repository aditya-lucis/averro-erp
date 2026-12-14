# API INTEGRATION GUIDELINES — Frontend ↔ FastAPI

**Purpose:** the binding conventions for connecting the approved frontend to the
future Averro FastAPI backend. Sources: Stage 4 doc 05 (372 endpoints / 16 segments),
ADR-023…032/043/045, Stage 2 §1.6 & §2.7. The frontend already implements its side of
this contract (`src/api/`); the backend must honor it — **the frontend must not
invent contracts** (gaps are registered, never improvised).

---

## 1. Principles

1. **OpenAPI is the single contract** (ADR-029): FastAPI-generated schema is committed
   under `contracts/openapi/`; breaking changes follow a 6-month deprecation policy
   with `Sunset` headers. Frontend types may be generated from it later; today they
   live in `frontend/src/api/types.ts`.
2. **The frontend never talks to the database** — only the versioned REST API.
3. **Versioning:** path segment `/v1` (16 segments: iam, organization, accounting,
   finance, procurement, inventory, sales, production, hcm, projects, bi, workflow,
   tax, ai, integration, system). `VITE_API_VERSION` controls the prefix.
4. **Environment:** `VITE_API_MODE=http` activates the real adapter; `mock` (default)
   runs the clearly-labeled in-browser demo backend.

## 2. Authentication boundaries

- **Bearer JWT access tokens** (EdDSA/RS256, `kid` rotation twice a year); minimum
  claims `sub, tenant_id, session_id, company_scope, amr, exp, iat`; access ≤ 15 min.
- **Refresh flow:** opaque refresh token bound to device_id + coarse IP network,
  rotated on every use; replay of an old refresh = theft → revoke the session chain.
  Frontend: `api/http.ts` performs one refresh + single replay on 401, then clears
  tokens and dispatches `averro:session-expired` (App.vue redirects to login).
- **M2M:** OAuth2 client-credentials per tenant (ADR-031); API keys hashed, scoped,
  ≤ 12-month expiry.
- Tokens live in `localStorage['averro.accessToken']` today (documented XSS tradeoff
  of the demo); when the backend lands, review cookie-based storage in a security ADR.

## 3. Authorization behavior

- **Frontend permission gating is a UX affordance only** — route `meta.permission`,
  `usePermission.can()`, nav filtering, button visibility. The backend enforces.
- Permissions: `<module>.<resource>.<action>` with `*`/`**` wildcards; catalog of
  ~200 codes today (`frontend/src/constants/permissions.ts`), to be sourced from the
  backend permission matrix.
- 403 responses render the forbidden state, never a silent empty page.

## 4. Request & response contracts

- **Envelope for lists:** `Paginated<T> { items, page, perPage, total }`.
- **Pagination:** dual offset/cursor with explicit limits; per-page options 10/20/50/100.
- **Filtering & sorting:** allowlisted fields only (server-side); frontend sends
  `q`, `status`, `from/to`, generic filter keys, `sort`, `page/perPage`.
- **Money/decimals: strings in JSON** — the frontend parses via `parseIdNumber`/
  `formatIDR`; never binary float money.
- **Dates:** ISO 8601 (`YYYY-MM-DD`, ISO datetime); display formats (DD/MM/YYYY,
  WIB) are `utils/format.ts` presentation concerns only.
- **Concurrency:** `ETag`/`If-Match` for optimistic updates; `version` field for
  draft documents.
- **Body limit** 10 MB; larger flows use presigned URLs (file management).
- **Rate limits:** 60 req/min/user, 600 req/min/tenant, 60 approve-actions/min —
  frontend surfaces 429 with `Retry-After`, never auto-hammers.

## 5. Idempotency (ADR-025)

- **`Idempotency-Key` header is mandatory for all mutating requests.** The frontend
  stamps a UUID on every POST (`api/http.ts`); PATCH/PUT/DELETE should follow the
  same rule as the backend exposes it.
- Server behavior: key + identical payload → replay original response with
  `Idempotent-Replay: true`; key + different payload → 409; TTL 72 h.
- Rationale: double-clicks, retries, and job replays must not create duplicate
  business transactions (duplicate posting is physically impossible at the DB level —
  5-column unique constraint).

## 6. Error normalization

- **RFC 7807 problem-details** bodies with the unified **`AVG-*` code catalog**
  (ADR-024, ~40 entries; class-embedded numbering).
- Frontend `utils/errors.ts` maps: **400, 401, 403, 404, 409, 422, 429, 500, 502,
  503, 504** → localized titles; parses field errors from RFC 7807 `errors[]` or
  FastAPI `detail: [{loc, msg}]` into form-level `mapFieldErrors`.
- `X-Request-ID` correlation id on every request; error surfaces carry it for
  support without leaking internals (no stacks/SQL/tokens — ever).
- Cross-tenant access returns **404, not 403** (no existence leak); suspended tenant /
  quota exceeded → 402 `QUOTA_EXCEEDED`; closed-period posting → 422; premature
  delete → 409.

## 7. Retry policy (frontend, implemented)

- **Only GETs auto-retry** (network/timeout, 429, ≥500; max 3, exponential backoff
  with jitter). **POST/PATCH/PUT/DELETE are single-shot** — financial mutations must
  never auto-repeat; the user re-triggers explicitly.
- Timeouts: `VITE_API_TIMEOUT` (default 30 s).

## 8. File upload & download

- Uploads via `FileUpload` component (client validation: accept types, ≤5 MB default)
  with multipart; server responds with presigned GET URLs for download; export flows
  (CSV) are frontend-generated today (`utils/export.ts`, ID-Excel conventions) and
  move to server-generated files when the backend exists (registered gap).

## 9. API client conventions (frontend side — already binding)

- **All HTTP through `src/api/`**: `api.get/post/patch/put/delete` facade; components
  never import axios. TanStack Query (`useResource`) wraps document CRUD with
  invalidation keys `['docs', key]`, `['approvals']`, `['widget', …]`.
- Option source composable (`useOptionSource`) caches 10 master endpoints
  (accounts, customers, vendors, items, warehouses, employees, departments,
  companies, periods, taxCodes) with 120 s staleness.
- Document actions: `POST {resource}/{id}/{action}` with idempotency — status
  transitions validated server-side against the same `STATUS_TRANSITIONS` machine
  the frontend mirrors (single source: backend).

## 10. Contract gaps register (honest state)

Tracked in `contracts/README.md`. Currently registered:
1. No OpenAPI schema exists yet (backend not started) — the 372-endpoint inventory
   in Stage 4 doc 05 is the design source.
2. Personalization endpoints (only frontend-specified server contract):
   `GET/PUT iam/users/me/preferences` (`{ preferences }` envelope) and
   `GET iam/companies/{id}/preferences` — adapter implemented, scope becomes
   `'server'` when available.
3. Server-side CSV/report file endpoints (exports are client-side today).
4. Feature-flag service (admin page is presentational demo until an ADR defines it).

**Rule:** a missing contract is documented as a gap + an issue — never an invented
endpoint or a silently divergent mock.

## 11. Checklist for the first backend integration PR

1. OpenAPI schema exported + committed to `contracts/openapi/`.
2. `VITE_API_MODE=http` path verified against a running FastAPI (login → me → one
   document list → one action) — replace mock assertions in `mock-flow.spec.ts`-style
   tests with contract tests against a schema-valid test server.
3. Error catalog aligned: backend `AVG-*` codes vs `frontend/src/utils/errors.ts`.
4. Rate limit + idempotency behaviors verified per §5.
5. This document updated with any ratified deviations (via ADR).
