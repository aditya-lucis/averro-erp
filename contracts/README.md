# contracts/ — API Contract Boundary

**Current state: a backend foundation scaffold exists (Issue #1 / PR #5) and serves
OpenAPI at runtime (`/api/v1/openapi.json`), but no schema artifact is committed yet.**
This directory is the reserved home for the FastAPI-generated OpenAPI artifacts
(ADR-029: OpenAPI is the single API contract, 6-month deprecation policy). It will be
populated at the first ERP endpoint — `contracts/openapi/openapi.json` + a versioned
changelog.

## Rules

1. **The frontend must not invent backend contracts.** All implemented frontend API
   behavior follows the approved conventions in `docs/api/API_INTEGRATION_GUIDELINES.md`
   (stage 4 doc 05 design: 372 endpoints / 16 segments, `/v1`, Bearer JWT,
   `Idempotency-Key`, RFC 7807 + `AVG-*` codes, `Paginated<T>`).
2. A missing contract is **registered below** and turned into a GitHub issue —
   never silently implemented or mocked as if real.
3. The in-browser demo adapter (`frontend/src/api/mock/`) is a development aid,
   clearly labeled DEMO in the UI. It mirrors the approved conventions; it is not a
   contract source.
4. When the first OpenAPI schema lands: contract tests + a schema-diff CI job are
   added in the same PR, and the frontend's `api/types.ts` is reconciled (or
   regenerated) against it.

## Contract Gap Register

| # | Gap | Consumer today | Owner when implemented |
|---|-----|-----------------|------------------------|
| 1 | No committed OpenAPI schema (foundation serves `/api/v1/openapi.json` at runtime; no ERP endpoints yet; design source = Stage 4 doc 05) | — | First ERP endpoint PR |
| 2 | Personalization endpoints: `GET/PUT iam/users/me/preferences` (`{preferences}` envelope), `GET iam/companies/{id}/preferences` — the only frontend-specified server contracts (adapter implemented, `scope:'server'` pending) | `frontend/src/personalization/adapter.ts` | IAM domain |
| 3 | Server-side report/CSV file endpoints (frontend exports are client-side via `utils/export.ts`) | `DocumentListPage`, reports | FIN/BI domains |
| 4 | Feature-flag service (admin page is presentational demo; mechanism requires an ADR) | `admin/pages/FeatureFlags.vue` | Platform |
| 5 | Global search endpoint shape (`GET search?q=…`) — implemented in mock; formalize in OpenAPI | `CommandPalette.vue`, `GlobalSearch.vue` | Integration domain |
| 6 | Dashboard endpoints (8 module dashboards implemented in mock; BI mart design = ADR-038 Proposed) | dashboard widgets | BI domain |

*Updated by PR whenever a gap is closed or discovered.*
