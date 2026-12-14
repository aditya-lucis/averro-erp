# MODULE OVERVIEW — Averro ERP Suite

Functional reference for the 8 ERP modules + Wisdom Engine + platform admin.
Authoritative sources: Stage 3 STG3-00 (shared contract) + STG3-01…08 (module specs),
Stage 2 (engines). Requirement IDs below are permanent — cite them in issues/PRs.
Frontend locations are the approved, implemented pages.

---

## Shared Contract (STG3-00) — applies to every module

- **Five business cycles:** O2C (SLS→INV→FIN), P2P (PRC→INV→FIN), Plan-to-Produce
  (PRD→INV→FIN), H2R (HCM→FIN), R2R (FIN→BI).
- **Standard status vocabulary** (12 states incl. DRAFT, PENDING_APPROVAL, APPROVED,
  POSTED, CLOSED, CANCELLED, VOID, REVERSED); no physical deletion of transactional
  documents; post-posting corrections only via reversal documents; all transitions audited.
- **Numbering:** `PFX-YYYYMM-NNNN` per (tenant, legal entity, document type);
  Faktur Pajak numbers from DJP/Coretax, always separate.
- **Three monopoly invariants:** (1) only the Accounting Engine writes GL journals
  via the 17-event catalog; (2) commitment documents (PR/PO/SO) post NO journal —
  they control budget/credit/reservation via non-posting events; (3) no module writes
  another module's tables — only events (outbox + idempotency) and domain services.
- **Master ownership:** CoA/currencies FIN · vendor PRC · customer SLS · item INV ·
  employee HCM · BOM PRD · warehouse INV · project PRJ · org structure CORE.
- **GL dimensions:** Subsidiari, Departemen, Lokasi, Kelas, (Proyek) — journals
  inherit from source documents.
- **Tax figures are effective-dated configuration, never code** (PPN 11% eff. via
  DPP 11/12 for non-luxury; PPh 21 TER A/B/C + Pasal 17 December; BPJS rates/ceilings;
  THR pro-rata; PKWT 5-year cap).

---

## 1. Averro Finance (FIN) — STG3-01 · `src/modules/finance/`
Backbone of R2R and the accounting end of O2C/P2P. 10 submodules: GL & multi-book,
AP, AR, cash & bank, fixed assets, budgeting, revenue recognition, Tax Engine
(shared), closing & checklist, expense claims + statements.
**Key rules:** BR-FIN-003 period gates; BR-FIN-004 atomic balance; BR-FIN-002 vendor
invoice uniqueness; BR-FIN-007/023 no journal deletion, VOID via reversal; BR-FIN-009
auto PPh withholding at payment (incl. DP); BR-FIN-011 effective-dated PPN;
BR-FIN-015 idempotent payment runs; BR-FIN-020 hard budget control; 3-way matching
(tolerance 2% price / 5% qty per line, D-06); monthly close ≤ 10 working days with
sub-ledger = GL gates.
**Frontend:** dashboard, COA tree, GL inquiry, manual journals, AR invoices/receipts,
AP bills/payments, periods, closing, bank reconciliation, credit limits, reports
(trial balance, balance sheet, P&L, cash flow), tax rates/faktur/e-bupot.
**SoD highlights:** AP input vs approve/release; journal create vs approve; bank rec
prepare vs review; reopen dual approval.

## 2. Averro Procurement (PRC) — STG3-02 · `src/modules/procurement/`
Upstream of P2P. PR with real-time budget check (FIN API), RFQ ≥ 3 vendors with
human award decision, PO + change orders, vendor management (legal docs, blacklist),
import purchasing (incoterms, PPh 22 import 2.5% PMK 34/2017), subcontract requests,
reorder suggestions from INV min/max.
**Key rules:** BR-PRC-001 budget block at submit; BR-PRC-004 active non-blacklisted
vendor only; BR-PRC-008 DP terms before approval; BR-PRC-009 vendor invoice
uniqueness service; BR-PRC-011 CO only on unreceived balance.
**Frontend:** PR/RFQ/quote/PO/CO/RTV lists & documents, vendor master with
performance, subcontract, reorder suggestions.
**SoD:** buyer ≠ goods receiver (cross-module with INV); vendor creator ≠ bank
verifier ≠ payment approver (3-way).

## 3. Averro Inventory (INV) — STG3-03 · `src/modules/inventory/`
Owner of item master, warehouses, all goods movements, and the costing engine
(FIFO layers / WAC per item — locked after first transaction). Perpetual stock
ledger: every movement has quantity and value origin. GRN with QC, putaway, picking/
DO, transfers with in-transit, adjustments & opname, landed cost, lot/serial/expiry
+ FEFO guard, reservations & ATP, NRV revaluation (CFO approval).
**Key rules:** BR-INV-001 no negative stock (opt-in per item/location, back to zero
same period); BR-INV-002/003 costing; BR-INV-005 movements only via documents;
BR-INV-018 sub-ledger = GL before soft close; BR-INV-019 in-transit not sellable;
BR-INV-020 one waybill = one active GRN (idempotency).
**Frontend:** item master (multi-UoM, cost method), warehouses (+3D spatial map,
ADR-014), stock ledger, movements, GRN/DO/TO/adjustment/opname/landed cost via
registry pages; ATP-driven availability.
**SoD:** opname counter ≠ variance approver; item creator ≠ cost-method changer.

## 4. Averro Sales & CRM (SLS) — STG3-04 · `src/modules/sales/`
Revenue engine of O2C: lead→opportunity→quote→SO→fulfillment handoff, pricing
(versioned price lists + discount matrix), returns (RA), commissions (accrue at
payment, clawback), targets, visit plans, recurring contracts, mobile sales.
**Key rules:** BR-SLS-001 credit exposure = open AR + open orders + new SO ≤ limit
(FIN AR API, Credit Controller holds); BR-SLS-004 discount beyond matrix needs
tiered approval; BR-SLS-011 NPWP duplicate hard-block (e-Faktur prerequisite);
BR-SLS-017 SO posts no journal; BR-SLS-018 cancellation saga (return DO + credit
memo + reservation release + commission correction).
**Frontend:** pipeline (kanban), customers, quotes, sales orders, RAs, activities,
visit plans, targets/commissions, contracts.
**SoD:** customer creator ≠ approver; credit-limit proposer (SLS) ≠ setter (FIN AR);
pricing publisher ≠ approver; no self-approval.

## 5. Averro Production (PRD) — STG3-05 · `src/modules/production/`
Plan-to-Produce: multi-level versioned BOM (frozen on released WOs), routing &
work centers, WO with cost estimate & capacity schedule, material issue (manual +
optional backflush), completions → FG receipt, scrap (tiered approval >3%),
rework, subcontract, WIP per operation/shift, zero-WIP close gate.
**Key rules:** BR-PRD-001 WO only from approved BOM effective at start date;
BR-PRD-003 close requires WIP zero; BR-PRD-009 subcontract cost charged once as
service; BR-PRD-013 input = good + scrap + remaining WIP; full MRP deferred
(Phase 2) — manual planning + INV reorder point.
**Frontend:** BOM/routing, work orders, material issues, completions, scrap,
rework, subcontract requests, production plan.
**SoD:** BOM maker ≠ approver; planner ≠ release approver; progress recorder ≠
completion recorder.

## 6. Averro Human Capital (HCM) — STG3-06 · `src/modules/hcm/`
H2R: employment admin (PKWTT/PKWT ≤5 y/outsourcing), attendance (machines,
shifts, overtime caps 4 h/d & 18 h/w — legal rejection, not approval), leave,
payroll (BPJS 4 programs + PPh 21 TER + THR), retro-pay, PHK settlement (UU
13/2003 jo. PP 35/2021 config tables), ESS.
**Key rules:** BR-HCM-001 attendance locked before payroll run (hard block);
BR-HCM-005 posted runs immutable (RetroPay only); BR-HCM-008 BPJS effective-dated
(ceiling JP Rp 11,086,300 since Mar 2026); BR-HCM-011 bank change dual verification
(two actors, next run); BR-HCM-017 disbursement only via FIN bank file; canonical
payroll math (THP Rp 9,649,200 / company cost Rp 11,930,350) is a living test.
**Frontend:** employees, employment, attendance, leave, overtime, payroll runs,
THR, PHK, recruitment/performance/training (light), ESS.
**SoD:** processor ≠ approver; master changer ≠ change approver.

## 7. Averro Project (PRJ) — STG3-07 · `src/modules/project/`
Project-to-Cash: projects/WBS/baseline/budget & commitment control (pre-emptive),
resource planning (HCM read-only, rate card), timesheets (separate from HCM
attendance — BR-PRJ-012), progress (PoC per PSAK 34 [policy assumption]) &
milestone billing (executed by FIN as AR), retention (release after BAST +
defect liability), actual cost aggregation from 5 sources (never duplicating source
documents).
**Key rules:** BR-PRJ-001 commitments+actuals ≤ budget (hard block); BR-PRJ-004
milestone billable only when progress approved; BR-PRJ-006 PoC data from PRJ,
journal #17 owned by FIN; BR-PRJ-007 no close with open retention/commitments
(exception OD-PRJ-02); canonical construction math (Rp 8.4 B contract, 5%
retention, PPh 4(2) 2.65%) is a living test.
**Frontend:** projects, WBS, budget, resources, timesheets, progress, billing
requests, project cost/margin.
**SoD:** PM's own timesheet approved by superior; budget preparer ≠ override approver.

## 8. Averro Business Intelligence (BI) — STG3-08 · `src/modules/bi/`
Read-only analytics: semantic layer + versioned metric dictionary, role-based
dashboards, report builder, financial-statement builder per book, statutory recaps
(SPT PPN pre-filing, PPh 21/1721, bukti potong, BPJS), scheduled distribution
gated on reconciliation, NLQ (semantic layer, not free SQL).
**Key rules:** BR-BI-001 no OLTP write path (dedicated read path/replica);
BR-BI-003 APPROVED metrics only; BR-BI-005 mart-GL reconciliation SLA total
variance Rp 0 (daily per domain); BR-BI-008 distribution held until RECONCILED
("better no report than a wrong report"); BR-BI-006 same RLS as operations.
**Frontend:** BI dashboards, report builder, NLQ assistant (permission-gated),
distribution admin.

## Wisdom Engine (AI) — S1 §13, S4 doc 10 · `src/ai/`
Provider-agnostic AI layer across all modules (not a standalone chatbot):
Provider Registry (AES-256 keys, never echoed), Model Router (capability-based,
fallback chains, per-tenant cost quotas), Prompt Registry (versioned), Tool
Registry (application services under calling-user identity), RAG (tenant-filtered),
LangGraph agents (human-in-the-loop), observability (token/cost/latency).
**Frontend pages (11):** Assistant (NLQ), Insights, OCR, Usage, History, Providers,
ModelRouting, Prompts, Workflows, Versions, AiAudit — all admin-configurable per
ADR-009 (18 capabilities).
**Governance:** AI never approves (BR-SOD-06); never posts directly; anomaly
detection flags, never mutates; actions audited as `ai:agent` with human approval
rows; 12 security test scenarios in the Stage-6 suite.

## Platform Admin — S2 domains · `src/admin/`
IAM (users, roles, permission matrix, sessions, API keys), organizations,
numbering, currencies, localization, SoD config, approval matrix, webhooks,
integrations, feature flags (presentation until an ADR defines the mechanism),
notification settings, audit logs, login history, system health.
**18 pages**, each permission-gated (`admin.*`).

---

## Cross-Module Dependency Map (summary)

- PRC → FIN: budget API, matching refs, DP flags · INV → PRC: fulfillment %, QC, OTIF.
- SLS → INV: reservations/DO/returns · SLS ↔ FIN: credit exposure, payments, credit memos.
- PRD → INV: issues/FG receipt · PRD → FIN: events #12/#13 · HCM → FIN: payroll event #14.
- PRJ → FIN: PoC + billing requests (event #17) · FIN → BI: statements + reconciliation.
- Tax Engine (FIN-owned shared service) consumed by PRC/INV/SLS/HCM/PRJ.
- Commitment documents (PR/PO/SO) never post journals; accounting effect flows only
  through the 17-event catalog via the Accounting Engine.

**Frontend note:** all module document UIs are config-driven through the shared
`DocTypeDef` registry (generic List/Form/Detail pages); bespoke pages exist only
for genuinely non-document screens (dashboards, trees, builders, maps).
