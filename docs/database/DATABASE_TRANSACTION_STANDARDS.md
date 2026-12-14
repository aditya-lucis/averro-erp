# DATABASE TRANSACTION STANDARDS — Averro ERP Suite

**Status:** BINDING for all backend engineering. Sources: Stage 2 Ch. 10 (cross-domain
consistency), Stage 1 ADR-004/007/019, Stage 4 (docs 04/05, ADR-022/025/033/042),
Stage 3 STG3-00 §5.10–5.11, Stage 6 review. PostgreSQL 16+ (target 18), SQLAlchemy 2.x,
Alembic.

> **DATABASE TRANSACTIONS ARE MANDATORY for all operations requiring atomicity,
> consistency, or coordinated persistence.** They are not optional enhancements; they
> are fundamental to Averro's data integrity. Multi-step business operations without a
> documented consistency strategy are prohibited and will not pass review.

---

## 1. ACID — Applied

| Principle | Averro rule | Example |
|---|---|---|
| **Atomicity** | All DB changes of a business use case commit together or roll back together. Never partially persisted business transactions; never report success before commit. | Posting a sales invoice: document → Posted + journal + stock ledger movement + outbox event — one transaction (Class A). Insufficient stock → everything rolls back, including the allocated journal number (the sequence stays dense). |
| **Consistency** | Business invariants enforced at the deepest possible layer (DB constraints, triggers, RLS), not only app code. | Debit = credit at commit (constraint trigger); period status gates via trigger; duplicate journal physically impossible (5-column unique). |
| **Isolation** | READ COMMITTED default, never assumed sufficient for invariants; explicit locking where concurrent violation is possible (§6). | Two users posting to the same PO line → serialized by `SELECT FOR UPDATE` on the stock rows. |
| **Durability** | Commit before acknowledging; PostgreSQL streaming replica for financial data; PITR (35 days) + 10-year archive; RPO ≤ 5 min, RTO ≤ 1 h; daily restore verification, quarterly DR drills. | A journal is "posted" only after COMMIT; the API returns 201 only post-commit. |

---

## 2. Transaction Boundary Rules

1. **Every business use case explicitly declares its transaction boundary** in the plan
   and issue. "One use case, one transaction boundary" (Stage 1 §7.1).
2. The boundary must encompass **all changes that must succeed or fail together**:
   journal posting + accounting balances; PO confirmation + status + audit events;
   goods receipt + stock movements + valuation entries; payment + settlement records;
   payroll run + GL entries; inventory adjustments; financial reversals; approval
   recording + state transitions.
3. **Consistency classes (Stage 2 §10.1) — declare one per use case:**
   - **Class A — synchronous-atomic**: single DB transaction. All financial posting,
     status changes with journal impact, stock moves with valuation. *"Choosing the
     wrong class — e.g. making journal posting asynchronous for architectural
     convenience — means surrendering the atomic guarantee that is the reason Averro
     exists."*
   - **Class B — eventually consistent**: transactional outbox (ADR-007). Notifications,
     read-model denormalization, BI sync, cache invalidation.
   - **Class C — heavy jobs**: queue-based (Celery, 5 queues — ADR-021): mass costing
     recalc, payroll runs, report generation. Class-A sub-transactions inside workers.
   - Any other choice requires a new ADR.
4. **No hidden boundaries**: repositories never commit or roll back independently;
   nested transactions (savepoints) only where explicitly justified and documented.
5. **Class-A canonical sequence** (PostSalesInvoice, Stage 2 §10.3):
   `SET LOCAL averro.tenant_id` → load document (optimistic `version` check) →
   final SoD/validation checks → lock period row → lock journal sequence & allocate
   number → lock stock rows, compute COGS (FIFO/WAC) → `AccountingEngine.post(instruction)`
   → UPDATE document → Posted (frozen) → outbox events (`SalesInvoicePosted`,
   `JournalPosted`) → audit listener rows → **COMMIT**.

---

## 3. Transaction Ownership

1. **The application use case owns the transaction** (boundary + begin/commit/rollback).
2. Repositories participate in the **session supplied by the application layer**;
   a single business use case coordinates multiple repositories in one transaction;
   do not open a separate connection per repository when atomicity is required.
3. Repository methods must not commit, roll back, or begin their own transactions
   in ways that break the owning use case.
4. FastAPI request handlers begin the transaction scope (dependency-injected
   session); workers construct their own scope around Class-A sub-units.
5. SQLAlchemy 2.x dual-mode (ADR-022): async sessions in the API tier, sync in
   workers — same transaction semantics, one persistent event loop per worker.

---

## 4. Commit & Rollback — Explicit Rules

- **Explicit lifecycle**: begin → operations → commit only after **all** operations
  succeed; rollback on any failure. Prefer context-managed scopes
  (`with session.begin():` or the FastAPI dependency equivalent).
- **Never** leave transactions open unintentionally; never depend on implicit commit
  as a substitute for clear ownership.
- **Exception propagation**: never swallow a DB exception and continue as if the
  transaction succeeded; map to the error catalog (`AVG-*`), roll back, return 5xx
  or 409 as appropriate.
- **Resource cleanup**: sessions closed by the context manager; aborted transaction
  states handled explicitly (`InFailedSqlTransaction` → rollback before reuse).
- **Success semantics**: an operation is successful only after COMMIT; API responses
  (201/200) are emitted after commit; audit rows committed with the business change
  (never a separate transaction for critical writes).

---

## 5. Isolation Levels & Concurrency Control

- Default **READ COMMITTED** — sufficient for most reads; **never assumed** to
  protect business invariants. Repeatable Read / Serializable only with an ADR-level
  justification (deadlock/serialization-failure handling costs).
- **Mechanisms to use deliberately**:
  - Row locks: `SELECT … FOR UPDATE` (Class-A paths only).
  - Unique constraints: duplicate journal (5 columns), duplicate vendor invoice
    per vendor, one active GRN per waybill, session/refresh chains.
  - FK + CHECK constraints: status vocabularies, non-negative debit/credit,
    one-sided journal lines.
  - Optimistic concurrency: `version` column (SQLAlchemy `version_id_col`) for
    draft edits; `ETag`/`If-Match` at the API layer.
  - Pessimistic where contention is structural (numbering, period gates, stock).
- **Canonical lock ordering (ADR-019) — mandatory for all Class-A use cases:**
  `tenant row → period → journal sequence → source document → stock (item, warehouse, sorted by id) → others`.
  All use cases acquire locks in this order; violations are review-blocking.
- **DB lock timeout 5 s; max 3 retries with exponential backoff**; then fail loudly.
- **No distributed locks on the financial path** — Redis locks only for light API
  idempotency and Class-C jobs.
- **Gate criterion**: 500-parallel stress test with **zero deadlocks** (Stage 2 gate #12).

---

## 6. Deadlock & Serialization Failure Handling

1. **Detect**: PostgreSQL SQLSTATE 40P01 (deadlock) and 40001/40R01 (serialization
   failure); classify as retryable at the adapter level.
2. **Bounded retry only where safe**: ≤3 attempts, exponential backoff; a retry must
   rerun the **complete safe transaction unit from its start** — never resume from a
   partially executed step; retries must preserve identity (§7).
3. **Lock ordering discipline** (§5) is the primary prevention; keep transactions
   short; no external calls inside transactions (§10).
4. **Log enough context for diagnosis without sensitive data** (tenant, use case,
   correlation id — never payloads with personal data or tokens).

---

## 7. Idempotency & Duplicate Prevention

**"Every retry must carry the same identity; a retry that creates a new identity is
a production-class bug — a real source of double transactions in ERPs."**

Four layers (Stage 2 §10.5):

1. **API layer**: `Idempotency-Key` header **mandatory for all mutating endpoints**;
   server stores `{key, request_fingerprint, response snapshot}`; TTL **72 hours**
   (ADR-025); same key + different payload → 409; replay → original response with
   `Idempotent-Replay: true`. (Frontend already sends it on every POST via
   `api/http.ts`; keep this contract.)
2. **Business layer**: Accounting Engine unique key
   `(tenant, company, source_doc_type, source_doc_id, event_type, book)` — replay
   returns the existing journal; duplicate posting is *physically impossible*.
3. **Outbox consumers**: dedup on `(event_id, consumer)`.
4. **Jobs**: `job_run_key` for Class-C reruns.

Rules:
- A disabled frontend button is NOT duplicate prevention; a pre-check is NOT
  enforcement — **critical uniqueness lives in the database**.
- Never blindly retry non-idempotent operations; classification must be explicit
  (the frontend already refuses to auto-retry POST/PATCH/PUT/DELETE — see
  `utils/errors.ts` `withRetry`).
- Business examples needing explicit care: concurrent journal posting; stock
  allocation; receipt/issue; payment processing; duplicate invoices; document number
  generation; approval transitions; credit limits; budget consumption; period locks.

---

## 8. Financial Transaction Integrity

- **Exact decimal arithmetic only**: `NUMERIC(18,2)` money, `NUMERIC(20,6)` prices,
  `NUMERIC(18,6)` quantities, `NUMERIC(18,8)` rates, `NUMERIC(9,6)` tariffs.
  Floating point for authoritative financial calculation is **prohibited**
  (JavaScript number math is display-only; backend Decimal/NUMERIC is authoritative).
- **JSONB never models financial data** — configuration and audit payloads only.
- Debit = credit per reporting currency, tolerance **Rp 0**; lines one-sided,
  non-zero (CHECK + deferred constraint trigger at commit — S6 AR-011 form:
  `CONSTRAINT TRIGGER … ON fin_journal_line DEFERRABLE INITIALLY DEFERRED`).
- Posting rules inside the transaction: period assert (FOR UPDATE on the period
  row) → semantic account resolution → FX to IDR reporting amount → balance check →
  number allocation → insert journal → instruction record → outbox → commit.
- **Posted journals are immutable** (BR-AE-14): no UPDATE (except `reversed_by`
  marking via freezing trigger), no DELETE for the app role; corrections via paired
  reversal journals dated in an open period; original never altered.
- **Period gates**: only Open posts; Soft-Closed special permission + reason;
  Hard/Year-Closed absolute, enforced by trigger as the last line of defense.
- A journal must never be marked posted if posting failed; a financial transaction
  must never be partially persisted.
- FIFO layers never negative; WAC recalculated at receipt; cost method locked after
  first transaction (restatement requires special approval).
- Sub-ledger ↔ GL zero-variance reconciliation before Soft Close (AP, AR, inventory,
  fixed assets, payroll clearing, WIP) is a closing gate, not a report.

---

## 9. Multi-Module Coordination

- Identify the **owning domain** of each workflow; other modules receive events or
  call the owner's application service — never write another module's tables.
- Same-PostgreSQL immediate atomicity → one coordinated transaction (Class A).
- **External systems / non-transactional steps** (Coretax, email, LLM, payments):
  a DB transaction can never roll them back — do not pretend otherwise. Use:
  - **Transactional Outbox** (ADR-007) for reliable event publication.
  - **Saga with compensation** for long flows (SO cancellation after DO →
    return DO + credit memo + reservation release + commission correction).
  - **Retryable background jobs** with explicit pending/failure states.
  - Choose by documented business requirements; introducing distributed
    transactions or microservices unnecessarily is prohibited (ADR-001).

---

## 10. External & AI Operations Inside Transactions — PROHIBITED

**Never hold a PostgreSQL transaction open while waiting for**: external HTTP
requests, third-party services, long-running AI inference, LLM responses, human
approval, or long background processing. Persist the intended operation state
idempotently (outbox/saga/pending state), close the transaction, then execute
externally. AI-triggered mutations go through the same application use cases,
authorization, idempotency, and transaction boundaries as ordinary requests —
never direct DB writes (AGENTS.md §11).

---

## 11. Multi-Tenant Transaction Safety

- Every transaction begins with `SET LOCAL averro.tenant_id = :id` derived from
  **verified JWT claims** (never request parameters); pgbouncer transaction-mode
  compatible.
- RLS on every tenant table (`USING/WITH CHECK tenant_id = current_setting('averro.tenant_id')::uuid`);
  **fail-closed**: missing tenant context must ERROR, not return empty results
  (BR-MT-03).
- App DB role: no BYPASSRLS, not table owner, not superuser; `SECURITY DEFINER`
  functions re-validate tenant context internally (BR-MT-11).
- Transactions must never be used to bypass tenant isolation; all queries/mutations
  respect the authenticated tenant context; tenant_id leads composite indexes.
- 100-pattern cross-tenant isolation suite runs in **every CI pipeline** and is a
  release gate (include AI/BI retrieval paths — vector store queries filter
  tenant_id with zero cross-tenant results).

---

## 12. Transaction Testing Requirements (mandatory)

For every critical transactional use case, test all ten scenarios:

1. Successful commit.
2. Failure → rollback (nothing persisted).
3. Partial-operation failure (second step fails → first step rolled back).
4. Duplicate request handling (same Idempotency-Key → same result, no double effect).
5. Concurrent execution where relevant (parallel posting, allocation races).
6. Database constraint violations surface as mapped errors (AVG catalog), no leaks.
7. Isolation/locking behavior (deadlock-free under canonical ordering; timeout path).
8. Idempotent retries (bounded; identity preserved; no duplicate journals/numbers).
9. Financial invariants (balance Rp 0; FIFO/WAC correctness; immutability of posted rows).
10. Audit consistency (audit rows committed with the change — never "data changed
    without audit" nor "audit without data").

**Real PostgreSQL is mandatory** for behavior depending on PostgreSQL semantics —
RLS, locking, isolation, constraints, triggers, deferred constraint triggers.
SQLite or mocked repositories are insufficient (Stage 2 TC-INT; Stage 6 Doc 03).
Use ephemeral PostgreSQL (testcontainers) with isolated, self-cleaning fixtures.
Property-based tests (Hypothesis) for invariants: journal balance conservation,
FIFO consumption, WAC re-convergence, numbering uniqueness/monotonicity,
effective 11% PPN, PPh 21 TER boundaries.

---

## 13. Migration Standards

- **Alembic only**; versioned, reproducible history; expand–contract for zero-downtime
  (add → backfill → contract in later release); explicit down-revision tested.
- **RLS active from the very first migration**; policy diffs are mandatory review
  artifacts; migration account is separate and never used at runtime.
- Never modify production schema manually; never delete/rename financial data
  without an approved migration plan; review locking/downtime of significant changes.
- Every migration: rollback test + CI run (masked snapshot); backup/restore
  considerations for risky changes documented in the PR.
- Audit schema changes additionally require two-person change management
  (`aud_schema_change`), a SOC-2 prerequisite.

---

## 14. Prohibited Database Practices

Multiple related writes without a consistency strategy · hidden commits inside
repositories · missing rollback handling · long-running transactions without
justification · external API calls inside open transactions · swallowing transaction
exceptions · assuming app-level validation prevents concurrent updates ·
uncontrolled raw SQL · queries bypassing tenant isolation (or RLS-off roles) ·
blind retry of non-idempotent operations · floating-point authoritative money math ·
marking success before commit · app checks as the only protection for DB-level
invariants · JSONB financial modeling · hard-deleting transactional data ·
direct cross-module table writes · cross-domain FKs.

---

## 15. Mandatory Transaction Review Checklist (every PR touching DB writes)

Answer every question in the PR description; an unanswered item blocks approval.

1. What is the business transaction boundary?
2. Which records must commit atomically?
3. Who owns the transaction (which use case)?
4. What happens when a later operation fails?
5. How is rollback handled?
6. Which isolation level is appropriate — and why is READ COMMITTED enough (or not)?
7. Is row locking required (`FOR UPDATE`)? On which rows, in which order (canonical order)?
8. Can concurrent requests violate a business invariant? How is it prevented at the DB level?
9. How are duplicate requests prevented (Idempotency-Key + DB uniqueness)?
10. Are DB constraints sufficient as the final enforcement layer?
11. Are external operations involved? (If yes: outbox/saga — never inside the transaction.)
12. Are retries safe and bounded, with preserved identity?
13. Are tenant boundaries preserved (RLS, SET LOCAL, fail-closed)?
14. Which transaction tests are included (which of the ten scenarios)?
15. Is the audit trail committed with the change?

If any question cannot be answered, **the implementation is not ready for approval.**
