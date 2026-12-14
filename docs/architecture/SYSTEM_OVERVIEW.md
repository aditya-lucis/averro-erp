# SYSTEM OVERVIEW — Averro ERP Suite Architecture

**Purpose:** one-page orientation for any engineer (human or AI) entering the
project. Deeper sources: Stage 1 (decisions), Stage 2 (foundation), Stage 4
(technical design), `PROJECT_STRUCTURE.md` (layout), `MODULE_OVERVIEW.md` (domains).

---

## 1. Product Shape

Multi-tenant SaaS ERP for Indonesian mid-sized businesses (Rp 10–500 miliar revenue,
10–150 employees, mostly PKP/VAT-registered) in distribution, light manufacturing,
and project-based services. Cloud-only, 3 subscription tiers (Starter Rp 499 rb –
Enterprise Rp 4.5 jt+/mo). Differentiators: automated Coretax-era tax compliance,
integrated Wisdom Engine AI, Indonesian-language support, NetSuite-class breadth at
local pricing. Five business cycles: O2C, P2P, Plan-to-Produce, H2R, R2R.

## 2. Architectural Style — Modular Monolith (ADR-001)

One FastAPI application + one PostgreSQL database, 13 bounded contexts with strict
table-prefix ownership, future extraction along the application-service + outbox seam.
**Not** microservices — ERP cross-module consistency (journal + stock + tax in one
atomic posting) is the reason this exists.

```
Vue 3 SPA (this package)
   │  REST /v1 (OpenAPI — ADR-029, the single contract)
   ▼
FastAPI ─ API layer (routers: validation, authn, idempotency keys — no business logic)
   ▼
Application layer (use cases — OWN the transaction boundary; Class A/B/C)
   ▼
Domain layer (pure: AccountingEngine, PeriodService, costing, tax, workflow rules)
   ▼
Infrastructure (SQLAlchemy repos (RLS + tenant filter) · outbox dispatcher ·
                 Celery workers · adapters: Coretax, SMTP, storage, LLM providers)
   ▼
PostgreSQL 16+ (sole transactional truth; RLS; hash-chained audit) + Redis (cache/lock/queue)
   + pgvector (separate cluster, ADR-033)
```

**Cross-module rules:** exactly two legal interaction paths — the owner's
application service, or outbox events. No cross-module table access; no cross-domain
FKs; loose `source_doc_type + source_doc_id` references; one document, one owner.

## 3. Data Flow — Canonical Example (PostSalesInvoice, Class A)

Single transaction: tenant context → load SO (optimistic version) → SoD/final checks
→ lock period row → allocate journal number → lock stock rows, compute COGS
(FIFO/WAC) → `AccountingEngine.post()` (balance Rp 0, semantic accounts, FX to IDR)
→ document → Posted (frozen) → outbox (`SalesInvoicePosted`, `JournalPosted`) →
audit rows → **COMMIT**. Any failure (e.g. insufficient stock) rolls back everything
including the allocated number. BI consumes via CDC from the outbox into per-domain
marts reconciled to GL daily (variance SLA Rp 0); dashboards show API data or honest
empty states.

## 4. Platform Services (Stage 2 foundation — 9 domains)

Multi-tenant foundation (RLS + atomic provisioning + break-glass) · IAM (JWT/refresh
rotation/MFA/RBAC/scopes) · Organization & numbering · Master data (owned + published
projection + snapshot columns) · Accounting periods (5 statuses + checklist + reopen
windows) · **Accounting Engine** (sole GL writer; 17-event canon) · Workflow &
Approval engine (declarative matrix, versioned snapshots, SLA escalation) · SoD
(6 conflict pairs, exceptions governed) · Immutable audit (hash chain, 10-year
retention per UU KUP).

## 5. Deployment & Operations (ADR-040/041/042, Stage 4 doc 12)

Single Jakarta cloud region (UU PDP + latency); managed Kubernetes; one multi-mode
image (API/worker roles); blue-green with ≤5 min rollback; PostgreSQL primary +
streaming replica + pgbouncer; Redis with AOF; observability via OpenTelemetry,
Prometheus, Grafana, Loki, Sentry. RPO ≤ 5 min / RTO ≤ 1 h; PITR 35 days + 10-year
archive; daily restore verification + quarterly DR drills. Environments: dev →
staging → pilot → production, defined at M0 (Stage 5).

## 6. Roadmap Context (Stage 5, milestones M0–M7)

M0 engineering readiness (repo/CI/standards) → M1 core platform (multi-tenant,
IAM/RBAC/SoD, org, master data, audit, workflow core) → M2 core financial &
inventory (Accounting Engine, periods, AR/AP, multi-book, FIFO/WAC, tax core —
the program's largest block, recommended M2a/M2b split, UD-13) → M3 procurement &
sales (3-way matching, O2C) → M4 tax & compliance (faktur, e-Faktur/Coretax
adapter, PPh) → M5 operational modules (production, HCM/payroll, project, fixed
assets) → M6 intelligence (BI marts, Wisdom Engine + guardrails) → M7 production
readiness (hardening, DR, UAT, Release Board). Alpha after M2; Pilot after M4;
GA 1.0 after M5+M7. Stage-6 conditions K-1…K-7 apply (see ADR-REGISTER.md §C).

## 7. Where Things Live (quick index)

| Need | Go to |
|---|---|
| What rule applies before I code? | `AGENTS.md` → `docs/engineering/GITHUB_WORKFLOW.md` |
| Which reusable component? | `docs/components/COMPONENT_REGISTRY.md` |
| Where does a module/feature belong? | `docs/architecture/PROJECT_STRUCTURE.md` + `docs/modules/MODULE_OVERVIEW.md` |
| Which requirement/ADR backs this? | `docs/architecture/DOCUMENTATION_TRACEABILITY.md` + `docs/decisions/ADR-REGISTER.md` |
| Transaction rules? | `docs/database/DATABASE_TRANSACTION_STANDARDS.md` |
| API conventions? | `docs/api/API_INTEGRATION_GUIDELINES.md` |
| Security rules? | `docs/security/SECURITY_BASELINE.md` |
| How do I validate? | `docs/testing/TESTING_STRATEGY.md` + TOOLCHAIN.md §6 |
| Release/packaging? | `docs/release/RELEASE_CHECKLIST.md` |
| Frontend implementation detail? | `frontend/docs/*` (8 files) + `frontend/README.md` |
