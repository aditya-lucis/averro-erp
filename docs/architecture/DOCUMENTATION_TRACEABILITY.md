# DOCUMENTATION TRACEABILITY — Averro ERP Suite

**Purpose:** connect every requirement family to (a) its authoritative source document
and (b) its implementation location today / planned location in the fullstack project.
No requirement may be implemented without a source; no gap may be hidden behind an
invented contract. Built from full-text reading of all source PDFs (2026-12-14).

**Status vocabulary:** `VERIFIED` (implemented & tested) · `IMPLEMENTED-FRONTEND`
(UI exists, backend pending) · `PLANNED` (design exists, code not started) · `GAP`
(no approved source or no owner yet).

---

## 1. Source Document Register (authority order)

| # | Document | ID / date | Authority |
|---|---|---|---|
| S1 | Stage 1 — Source Analysis & Architecture Decisions | v1.0, 2026-12-12 | ADR-001…015, 11 critical business rules, 11 bounded contexts, 7 reconciled conflicts, RTM epics, decision-label governance |
| S2 | Stage 2 — Core ERP Foundation (9 domains) | v1.0, 2026-12-12 | BR-MT/IAM/ORG/MD/PER/AE/WF/SOD/AU (106 rules), TC scenarios, transaction classes A/B/C, lock ordering, ADR-016…020 |
| S3 | Stage 3 — Module Specifications (8 modules) | v1.0, 2026-12-12 | STG3-00 contract + 8 modules: 214 FRs, 156 BRs, 130 TST, 70 ODs, 17-event canon, 41 cross-module rules |
| S4 | Stage 4 — Technical Design Report | v1.0, 2026-12-12 | Stack canon (Vue 3.5/FastAPI/PG16+/Tailwind 4), ERD 160 entities, 372 endpoints/16 segments, ADR-021…046, RFC 7807 + AVG codes |
| S5 | Stage 5 — Engineering Roadmap | v1.0, 2026-12-13 | Backlog (79 epics/248 FT/98 US/153 TT), milestones M0–M7, DoD (10 items), 12 quality gates, 35 risks, UD-01…17 |
| S6 | Stage 6 — Architecture Review (Consistency) | v1.0, 2026-12-13 | 32 findings (AR-001…032: 3 CRITICAL/10 HIGH/14 MEDIUM/5 LOW), verdict APPROVED-WITH-CONDITIONS, K-1…K-7 |
| BP | Business Proposal V2.0 | Dec 2026 | Market, pricing (3 tiers), unit economics — architecture superseded by S1 (7 documented conflicts) |
| FE | Frontend implementation docs (this repo) | v1.1.0, 2026-12-14 | `frontend/docs/*` (8 files), QA/audit/release reports — the approved UI reference |

**Conflict-resolution protocol (S1 §2.3):** latest technical instruction > later approved
stage (via ADR) > earlier stage > business proposal. All known conflicts are listed in
§4. **Never resolve a critical financial/security/database/architecture conflict
silently — write an ADR.**

---

## 2. Requirement Traceability Matrix

### 2.1 Platform & Cross-Cutting

| Requirement (source) | ID system | Status | Today (frontend) | Future location |
|---|---|---|---|---|
| Multi-tenant isolation, RLS + verified claims (S1 ADR-002; S2 BR-MT-01…03) | BR-MT-01…12 | PLANNED (backend) | Mock mirrors RBAC; permissions in `constants/permissions.ts` | `backend/app/infrastructure/db/` tenant context middleware + RLS migrations |
| IAM: JWT, refresh rotation, MFA for risky roles, NIST 800-63B (S2 Ch.2) | BR-IAM-01…14 | PLANNED | `stores/auth.ts`, `api/http.ts` (Bearer, 401→refresh→replay) | `backend/app/api/v1/iam/` + `application/platform/` |
| Permission catalog & RBAC (S1 PLT-005; S3 STG3-00) | ~200 codes | IMPLEMENTED-FRONTEND | `constants/permissions.ts` (catalog + 12 roles + wildcard matcher), `usePermission`, route guards, nav filter | Backend owns catalog; frontend consumes |
| Organization hierarchy Tenant→Company→Branch→Warehouse (S2 Ch.3) | BR-ORG-01…11 | IMPLEMENTED-FRONTEND (company switcher) | `Topbar.vue` company switcher + auth store | `backend/…/org/` + `org_*` tables |
| Document numbering `PFX-YYYYMM-NNNN`, gapless, per (tenant, company, type) (S2 §3; S3 §5.1) | BR-ORG-04 | IMPLEMENTED-FRONTEND (display) | `DocumentNumber.vue`, mock numbering engine | `org_numbering_sequence` + SELECT FOR UPDATE in backend |
| Workflow & approval engine, declarative matrix, versioned snapshots (S2 Ch.7; ADR-008/019) | BR-WF-01…12, TC-WF | PLANNED | Mock approval trail + `ApprovalTimeline`/`WorkflowStepper`; approval matrix admin page (demo) | `backend/app/shared/workflow/` + `wfl_*` |
| Segregation of duties, 6 minimum pairs, exceptions ≤90 d (S2 Ch.8; ADR-020) | BR-SOD-01…10 | IMPLEMENTED-FRONTEND (advisory) | `SOD_PAIRS` in permissions.ts; SoD admin page (demo) | Backend enforcement at submit + approve |
| Immutable audit trail, hash chain, 10-year retention (S2 Ch.9; ADR-018/028/042) | BR-AU-01…10 | IMPLEMENTED-FRONTEND (display) | `AuditTrail.vue`, `ActivityFeed`, audit logs admin (demo) | `aud_change_log` + SQLAlchemy listener in same transaction |
| Personalization & adaptive UI (FE Task D; S4 doc 03 design system) | — | VERIFIED (54 unit tests + smoke) | `personalization/` engine, `theme/`, settings 11 sections | `HttpAdapter` → `iam/users/me/preferences` (S2) |

### 2.2 Finance & Accounting (S2 Ch.5–6; S3 STG3-01; S4 doc 04)

| Requirement (source) | ID system | Status | Today | Future location |
|---|---|---|---|---|
| Accounting Engine sole GL writer, `post()/reverse()`, idempotent (S1 ADR-004; S2 BR-AE-01…03) | BR-AE-01…15, TC-AE | PLANNED | Mock enforces posted-immutability (409 AVG-FIN-0009 — ✔ mock-flow test) | `domain/finance/accounting_engine/` |
| Journals balance, tolerance Rp 0, constraint trigger (S2 §6.3.2; S6 AR-011) | BR-AE-02 | PLANNED | — | Deferred constraint trigger on `fin_journal_line` |
| Period 5 statuses + closing checklist + reopen 48 h (S1 ADR-005; S2 Ch.5) | BR-PER-01…10 | IMPLEMENTED-FRONTEND | `Periods.vue`, `Closing.vue`, `PERIOD_STATUS` constants | `domain/finance/period_service` + trigger guards |
| 17-event posting canon + GR/IR (S2 §6.10; S3 STG3-00 §8; ADR-034 proposed) | event #1…17 | PLANNED | Mock posts `journalRef` on document post | Posting-rule config tables seeded from canon |
| Reversal-only corrections; no journal deletion (S2 BR-AE-07/14; BR-FIN-007/023) | — | IMPLEMENTED-FRONTEND (semantics) | `EDITABLE_STATUSES`, workflow actions void/reverse with reason | Backend + DB freezing triggers |
| COA, leaf-postable, SAK EP template, 63-account demo (S2 §6.3.1; S3) | — | IMPLEMENTED-FRONTEND | `Coa.vue` tree; mock 63-account SAK EP COA | `fin_account` + template seeding |
| AP/AR: 3-way matching tolerance 2%/Rp 500 k, duplicate invoice block, payment run idempotent (S3 FIN BR-001/002/015; D-06) | BR-FIN-* | PLANNED | `VendorBills/ARInvoice/…` pages via DocTypeDefs | `application/finance/` use cases |
| Budget: availability = approved − actual − commitment (S3 FIN §3.6; ADR-037 proposed) | BR-FIN-020 | PLANNED | — | `application/finance/budget/` |
| Tax: effective-dated codes (PPN 11% eff. via DPP 11/12, PPh 22/23/4(2), e-Faktur, e-Bupot) (S3 STG3-00 §12; ADR-015 proposed) | TAX-001…007 | IMPLEMENTED-FRONTEND (registry + pages) | `TaxRates/FakturPajak/EBupot.vue`; mock 15 effective-dated codes | `backend/…/tax/` + Tax Engine + Coretax adapter (ADR-015) |
| Multi-book SAK EP primary + PSAK/IFRS adjustments (S1 ADR-006) | — | PLANNED (demo labels) | Book switcher UI in reports | Posting-rule per book; adjustment rules |

### 2.3 Operational Modules (S3 STG3-02…08)

| Module | Key rules (source) | Status | Today | Future location |
|---|---|---|---|---|
| Procurement (PRC) | BR-PRC-001 budget block at submit; BR-PRC-009 vendor invoice uniqueness service; BR-PRC-010 PPh 22 import 2.5%; RFQ ≥3 vendors | IMPLEMENTED-FRONTEND (document flows demo-complete) | PR/RFQ/PO/RTV/vendor pages via registry; mock P2P flow tested | `application/procurement/` |
| Inventory (INV) | BR-INV-002 FIFO layers; BR-INV-003 WAC on receipt; BR-INV-004 method locked post-first-transaction; BR-INV-018 sub-ledger=GL before soft close | IMPLEMENTED-FRONTEND | Items/warehouses/stock ledger/movements/3D map; ATP search | `domain/inventory/costing/` |
| Sales & CRM (SLS) | BR-SLS-001 credit exposure formula; BR-SLS-004 discount matrix approval; BR-SLS-017 SO posts no journal; NPWP dedup | IMPLEMENTED-FRONTEND | Lead→opportunity→quote→SO→RA pipeline; CPQ demo | `application/sales/` |
| Production (PRD) | BR-PRD-001 WO only from approved BOM; BR-PRD-003 close requires WIP zero; #12/#13 events | IMPLEMENTED-FRONTEND | BOM/WO/scrap/rework pages | `application/production/` |
| Human Capital (HCM) | BR-HCM-001 attendance lock before run; BR-HCM-003 overtime caps (4 h/d, 18 h/w); BR-HCM-005 posted runs immutable; BR-HCM-011 dual bank-change verification | IMPLEMENTED-FRONTEND | Employees/attendance/leave/payroll/THR/PHK pages; BPJS/PPh 21 TER demo | `application/hcm/` |
| Project (PRJ) | BR-PRJ-001 commitment ≤ budget; BR-PRJ-006 PoC data from PRJ, journal owned by FIN; retention per milestone | IMPLEMENTED-FRONTEND | Projects/WBS/timesheet/progress/billing pages | `application/project/` |
| BI (BI) | BR-BI-001 no OLTP write path; BR-BI-005 mart-GL reconciliation Rp 0; BR-BI-008 distribution gated on reconciliation | IMPLEMENTED-FRONTEND (dashboards + NLQ demo) | BI dashboards + NLQ (permission-gated, demo intents) | `bi/` marts + read replica path |

### 2.4 Wisdom Engine / AI (S1 ADR-009/010; S4 doc 10; S6 Doc 04 Part B)

| Requirement | Status | Today | Future |
|---|---|---|---|
| Provider-agnostic registry, 3 adapter types, 18 admin configs (S4 §1) | IMPLEMENTED-FRONTEND (admin UI) | `ai/pages/Providers, ModelRouting, Prompts, Versions, Workflows, Usage, AiAudit, History, Ocr, Insights, Assistant` | `infrastructure/adapters/llm/` + provider registry |
| AI never approver (BR-SOD-06); human-in-the-loop absolute | VERIFIED (design) | Mock NLQ permission-guarded (e2e) | Tool wrappers call application use cases under calling user identity |
| RAG/NLQ tenant filter; semantic layer only (S2 TC-MT-13; ADR-043) | IMPLEMENTED-FRONTEND (NLQ demo intents, 422 on empty) | `Assistant.vue` + `bi/ask` mock | LangGraph agents + registered semantic datasets |
| 12 extreme AI security scenarios in test suite (S1 §13.3) | PLANNED | — | Stage-6 test suite items |

### 2.5 Engineering & Infrastructure (S4 docs 11–15; S5)

| Requirement | Status | Reference |
|---|---|---|
| CI gates: typecheck/lint/unit/build (this package) | VERIFIED (locally + workflow file) | `.github/workflows/frontend-ci.yml` |
| Property-based invariant tests (balance, FIFO, WAC, 11% PPN, TER) | PLANNED | Stage 4 doc 13; database standards §12 |
| 100-pattern RLS isolation suite in CI | PLANNED | S2 §1.8 |
| RPO ≤5 min / RTO ≤1 h; PITR 35 d + 10-year archive (ADR-042) | PLANNED | infra docs when created |
| Expand–contract migrations; RLS from migration #1 (S2 §1.7) | PLANNED | database standards §13 |

---

## 3. Frontend Verification Evidence (what "VERIFIED" means here)

| Gate | Result | Date | Evidence |
|---|---|---|---|
| `npm run typecheck` (vue-tsc strict) | 0 errors | 2026-12-14 | This packaging run |
| `npm run lint` | 0 errors (6,079 stylistic warnings) | 2026-12-14 | This packaging run |
| `npm run test:unit` | 185/185 pass (11 files) | 2026-12-14 | This packaging run |
| `npm run test:e2e` (Playwright/Chromium) | 22/22 pass | 2026-12-14 | This packaging run (after P1 fix, §4.3) |
| `npm run build` | success 8.9 s | 2026-12-14 | This packaging run |
| Settings smoke (11 sections, persistence) | pass | 2026-12-14 | Prior run, reported in `frontend/AVERRO_TEST_REPORT.md` |
| P1 regression found & fixed | sidebar auto-expand race | 2026-12-14 | §4.3 below |

---

## 4. Conflict & Gap Registers

### 4.1 Documented cross-document conflicts (all resolved by protocol in §1)

| Conflict | Resolution | Where |
|---|---|---|
| React vs Vue (proposal V1/V2 vs instruction) | Vue 3 + TS + Tailwind 4 (final instruction wins) | S1 §3.2 #1, ADR-011 |
| NestJS vs FastAPI | Python + FastAPI sole backend | S1 §3.2 #2, ADR-012 |
| Microservices/ClickHouse/Kafka (proposal) vs modular monolith | Modular Monolith + PG + Redis/outbox (Kafka re-evaluated at scale) | S1 §3.2 #5–6, ADR-001/007 |
| Costing: 4 methods (proposal) vs 2 | FIFO + moving WAC only; LIFO/standard deferred (Phase-4 candidates) | S1 §3.2 #7, ADR-013 |
| Period 4 vs 5 statuses | 5 statuses (Future/Open/Soft/Hard/Year Closed) — S1 Exec Summary stale | S4 §7 conflict #2; K-3 |
| Audit retention 7 vs 10 years | 10 years (UU KUP Art. 28) | S4 §7 #6, ADR-042 |
| AP Bill journal: S3 example debits inventory at bill vs S4 GR/IR canon | S4 canon wins (GRN: Dr INVENTORY/Cr ACCRUAL; bill: Dr ACCRUAL/Cr AP); S3 example must be corrected | S6 AR-005, K-3 |
| S2 FX example arithmetic | Correct values 112,850,000 / gain 1,850,000 | S6 AR-006 |
| SO number reused for two different orders in S3 examples | Renumber required before golden tests | S6 AR-019, K-3 |
| Idempotency TTL 24 h (S2) vs 72 h (S4) | 72 h (ADR-025) | S6 AR-023 |
| Event #12 issuer prd vs inv | Pending ADR-044 ratification (recommendation: PRD) | S6 AR-007 |
| PPh 21 TER regulation cited as PP 58/2023 (BP) vs PMK 168/2023 (S1) | PMK 168/2023 (S1 RTM); verify before config | S1 §4.1 TAX-005 |

### 4.2 Open decision registers (do NOT implement unilaterally)

- **8 ADRs Proposed** (ratify before implementation): ADR-015 (Coretax path — also
  `NEEDS VALIDATION` externally), ADR-034 (17-event canon + GR/IR), ADR-035 (landed
  cost), ADR-036 (subcontract), ADR-037 (budget), ADR-038 (BI mart), ADR-039
  (commission), ADR-044 (event catalog). See `docs/decisions/ADR-REGISTER.md`.
- **Stage-6 conditions K-1…K-7** (remediation batches before Sprint 1 freeze / M2 / GA):
  corrected sprint sequence, estimation model, missing backlog (AR-001…003), ADR
  ratification (K-2), canon corrections (K-3), UD-01 written closure (K-4), UD-03
  decision with impact analysis (K-5), AI FR baseline (K-6), balance-trigger spec (K-7).
- **Open decisions:** UD-01…UD-17 (Stage 5 §12, UD-01 blocking), D-01…D-18 (Stage 1/2),
  OD-CORE-01…03 + 70 module ODs (Stage 3). Full list with deciders/deadlines: S5 §12.

### 4.3 Packaging-run finding (new, this release)

| ID | Finding | Resolution |
|---|---|---|
| PKG-01 | **P1 regression**: Sidebar accordion auto-expansion lost on first navigation (race between the immediate `watch` in `Sidebar.vue` and the async `load()` in `personalization/store.ts` which replaced `navigation.expandedGroups`); caught by e2e `finance-flow.spec.ts` ("Dasbor Keuangan" child invisible) | Fixed in `frontend/src/personalization/store.ts` `load()`: transient expansion state is merged into both `config` and `saved` (no phantom dirty flag). All gates re-run green (typecheck, lint, unit 185/185, e2e 22/22, build) |

### 4.4 Contract gaps (frontend → FastAPI)

Registered in `contracts/README.md` — the personalization endpoints
(`iam/users/me/preferences`, `iam/companies/{id}/preferences`) are the only frontend-
documented server contracts; everything else awaits the Stage-4 doc-05 OpenAPI
inventory (372 endpoints). **The frontend must not invent endpoints beyond these.**
