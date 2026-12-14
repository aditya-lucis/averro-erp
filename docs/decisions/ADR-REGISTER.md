# ADR REGISTER — Architecture Decision Records

**Total: 46 ADRs (ADR-001 … ADR-046). 38 Accepted · 8 Proposed.**
Status source: Stage 1 §15 (ADR-001…015), Stage 2 (ADR-016…020), Stage 4 (ADR-021…046),
cross-checked against Stage 6 review (AR-004/AR-015 counting corrections applied:
Stage 4's "20 Accepted + 6 Proposed" self-count was off; the register below uses the
per-ADR statuses). **Proposed ADRs must be ratified by the Architecture Committee
before dependent implementation** (Stage 6 K-2 deadlines noted).

**Rule:** an ADR is superseded only by a new ADR with a documented reason (S1 §15).
Supersession links are mandatory. New decisions follow `ADR-TEMPLATE.md`.

---

## A. ACCEPTED — Binding decisions (38)

| ADR | Decision (one line) | Key context | Born |
|---|---|---|---|
| ADR-001 | **Modular Monolith** with strict domain boundaries (one FastAPI app, one PostgreSQL DB, 11+ bounded contexts, cross-module table access banned) | Scored 41/45 vs microservices 28 (9 criteria); ERP needs cross-module ACID | S1 |
| ADR-002 | Multi-tenancy: **shared schema + PostgreSQL RLS** (`tenant_id` from verified token claims via `SET LOCAL`), hybrid dedicated-DB escape for enterprise | Cheapest per-tenant cost; single migration run; 100-pattern isolation suite in CI | S1 |
| ADR-003 | **UUIDv7 primary keys** (app-generated on PG ≤17); document numbers via per-(company, period) sequence | URL-safe, no volume leakage, time-ordered | S1 |
| ADR-004 | **Centralized Accounting Engine** as sole GL writer: `post(instruction)` / `reverse(id, reason)`; declarative effective-dated posting rules; idempotent by 5-column unique key | Critical business rule #1 | S1 |
| ADR-005 | Accounting period **5 statuses** (Future→Open→Soft Closed→Hard Closed→Year Closed), closing checklist, approved reopen ≤48 h window | Corrects the 4-status text in S1 exec summary (K-3) | S1 |
| ADR-006 | **Multi-book**: SAK EP primary + PSAK/IFRS secondary via adjustment posting rules (never journal copying); SAK EMKM as template | Anti-duplication principle | S1 |
| ADR-007 | **Transactional outbox** for cross-module events (same-transaction write, dispatcher + retry + DLQ, per-consumer idempotency) | Strong consistency without dual-write | S1 |
| ADR-008 | **Approval Engine as shared-kernel platform service**: declarative approval matrix + evaluative SoD; flat by design (not BPMN; BPMN deferred Phase 4) | 95% of ERP approval needs are tiered value/scope | S1 |
| ADR-009 | **Provider-agnostic LLM architecture**: registry + adapters + capability matrix + model router + fallback; API keys AES-256-encrypted, never echoed | No vendor lock-in; admin-configurable (ADR-009 in S1; detailed in S4 doc 10) | S1 |
| ADR-010 | **LangGraph agent orchestration with human-in-the-loop**: stateful agents, checkpoints, tools = authorized application services; financial actions always proposal + approval | Auditability + crash recovery | S1 |
| ADR-011 | Frontend **Vue 3 + TypeScript + Tailwind CSS 4** + Pinia (final instruction over proposal's React) | Resolves conflict #1 | S1 |
| ADR-012 | Backend **Python + FastAPI + SQLAlchemy 2.x + Alembic + PostgreSQL**; Redis cache/lock/queue (final instruction over NestJS) | One language with AI stack | S1 |
| ADR-013 | Inventory costing **FIFO + moving weighted average only**; LIFO/standard deferred (Phase-4 candidates) | Final instruction + market practice | S1 |
| ADR-014 | **Three.js restricted to warehouse spatial visualization** (lazy-loaded); forbidden for tables/forms/dashboards | Bundle control; scope aligned with S5 (AR-027 note) | S1 |
| ADR-016 | Multi-tenant foundation: atomic tenant provisioning, lifecycle, break-glass without RLS bypass | S2 Ch.1 | S2 |
| ADR-017 | Organization structure + **owned master with published projection** (snapshot columns on documents; code immutable; soft delete) | S2 Ch.3–4 | S2 |
| ADR-018 | **Immutable audit trail**: append-only, per-tenant SHA-256 hash chain, daily verification, change_log never pruned | S2 Ch.9 | S2 |
| ADR-019 | **Canonical lock ordering + concurrency contract** (tenant→period→sequence→document→stock; timeout 5 s; retry ≤3; 500-parallel zero-deadlock gate) + workflow SLA scanning | S2 Ch.7/§10.4 | S2 |
| ADR-020 | **SoD exception governance**: max 90 days, reason, tenant-admin + MFA, granted through the Workflow Engine itself; minimum matrix cannot be disabled | S2 Ch.8 | S2 |
| ADR-021 | **Celery + Redis broker, five canonical queues** for Class-C jobs | S4 | S4 |
| ADR-022 | **SQLAlchemy 2.x dual-mode**: async in API tier, sync in workers; pgbouncer 1.21+ compatible | S4 | S4 |
| ADR-023 | Tenant context via **`SET LOCAL averro.tenant_id` GUC** per transaction | S4 | S4 |
| ADR-024 | **RFC 7807 problem-details + unified `AVG-*` error catalog** (~40 entries) | S4 (AR-014: final table must be published) | S4 |
| ADR-025 | **Idempotency-Key with TTL 72 h**, request fingerprint, response snapshot, 409 on mismatch | S4 (AR-023: 24 h residue corrected to 72 h) | S4 |
| ADR-026 | **Bahasa Indonesia first** via vue-i18n (ID default, EN fallback) | Resolves D-10 | S4 |
| ADR-027 | Mobile strategy: **responsive web + PWA**; native mobile deferred | Resolves D-11 | S4 |
| ADR-028 | Audit hash-chain verification: **daily + Merkle checkpoints** | Resolves D-18 | S4 |
| ADR-029 | **OpenAPI as the single API contract + 6-month deprecation** (Sunset header) | S4 | S4 |
| ADR-030 | **Outbound webhooks HMAC-signed** with retry, DLQ, replay | S4 | S4 |
| ADR-031 | M2M auth: **OAuth2 client-credentials per tenant** | S4 | S4 |
| ADR-032 | **Two-stage DPP "nilai lain" rounding** for Indonesian VAT (PMK 131/2024) | S4 | S4 |
| ADR-033 | **pgvector in a separate cluster** (not on the OLTP database) | S4 | S4 |
| ADR-040 | Deployment: **single multi-mode container image** (API/worker) on managed Kubernetes, blue-green | S4 | S4 |
| ADR-041 | Secrets: **four-tier model, envelope encryption for LLM keys; SOPS + age evolving toward Vault** | S4 | S4 |
| ADR-042 | Backup/retention: **PITR 35 days + 10-year archive (UU KUP Art. 28), quarterly DR drills** | S4 | S4 |
| ADR-043 | **NLQ only over registered semantic datasets** (allowlist, row limits, timeouts, DDL/DML rejected) | S4 | S4 |
| ADR-045 | First-party authentication (Argon2id, MFA for sensitive roles, `perm_version` claim); federation/SSO deferred | S4 | S4 |

## B. PROPOSED — Not yet ratified (8) — ratify before dependent implementation

| ADR | Decision (proposed) | Blocks | Ratification deadline (S6 K-2) |
|---|---|---|---|
| **ADR-015** | Coretax integration via official path (PJAP partnership or DJP API) with manual-export fallback — also externally `NEEDS VALIDATION` (PER-11/2025) | Tax Engine connector (M4/EP-TAX-04) | Stays Proposed until D-01 external validation (X-1); manual-assist default until then |
| **ADR-034** | **17-event accounting canon + GR/IR pattern** (canon of event→journal mappings) | Golden tests TC-AE-01, AR/AP implementation (K-3 prerequisite) | Before Sprint 6 |
| **ADR-035** | Landed cost allocated to remaining cost layers; consumed portion to current-period COGS | Inventory landed cost (OD-INV-03) | Before Sprint 6 |
| ADR-036 | Subcontractor cost via event #7 WO-dimensioned (charged once as service) | PRD subcontract | Before M3–M4 planning |
| ADR-037 | Single FIN budget model, project-dimensioned | Budget + PRJ (OD-PRJ-01) | Before M3–M4 planning |
| ADR-038 | Unified BI mart on PostgreSQL (vs separate columnar store) | BI (OD-BI-01/02) | Before M6 |
| ADR-039 | Commission: accrue at payment received; disburse via payroll | SLS/HCM interface (OD-SLS-01/OD-HCM-10) | Before M3–M4 planning |
| ADR-044 | Consolidated event catalog (`<domain>.<aggregate>.<action>`; PRD as sole issuer of #12) | Event-driven integrations (AR-007) | Before Sprint 6 |

## C. Governance notes

1. **Supersession** requires a new ADR + reason; never edit an Accepted ADR in place.
2. Stage-6 counting corrections applied here (AR-015): earlier self-counts
   ("20 Accepted + 6 Proposed") were wrong; this register is the reconciled list.
3. Related open registers (decide, don't implement unilaterally): **UD-01…UD-17**
   (Stage 5 §12; UD-01 tenant-isolation written closure is K-4, first day of Sprint 1),
   **D-01…D-18** (Stage 1/2 open decisions), **70 ODs** in Stage 3 (8–9 of them
   Stage-4 blockers: OD-CORE-01/02/03, OD-FIN-08, OD-PRC-05, OD-INV-03, OD-SLS-01,
   OD-PRD-05, OD-PRJ-01, OD-BI-01), and Stage-6 findings **AR-001…AR-032** with
   remediation batches 1–4 and conditions **K-1…K-7**.
4. ADR numbering: next available is **ADR-047**.
