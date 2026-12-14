# SECURITY BASELINE — Averro ERP Suite

**Binding security rules for all engineering. Sources: Stage 1 §4.1 (SEC/TAX/PLT
requirements), Stage 2 Ch.1–2 & 9, Stage 4 doc 06 (14 attack vectors, 3-layer
isolation), ADR-009/016/018/028/033/041/045, UU No. 27/2022 (UU PDP), OWASP ASVS
4.0.3, NIST SP 800-63B.**

---

## 1. Multi-Tenancy & Isolation (the #1 product risk — R-04/R-21)

- Shared schema + **PostgreSQL RLS on every tenant table**
  (`USING/WITH CHECK tenant_id = current_setting('averro.tenant_id')::uuid`);
  `SET LOCAL` per transaction from **verified JWT claims** — never client-supplied
  parameters (ADR-002/023).
- **Fail-closed:** queries without tenant context must error, not return empty
  results (BR-MT-03).
- App DB role: no BYPASSRLS, not table owner, not superuser; SECURITY DEFINER
  functions re-validate tenant context (BR-MT-11).
- **100-pattern cross-tenant isolation suite in every CI pipeline** + pre-GA
  penetration test (release gates).
- Frontend: company scoping is a filter, never a boundary (mock mirrors this).
- AI/BI retrieval paths included in isolation testing (vector store + semantic layer
  tenant filters — zero cross-tenant results, TC-MT-13).

## 2. Authentication & Authorization

- **Argon2id** password hashing; policy per NIST SP 800-63B (min 8, support ≥64, no
  forced rotation, breach screening); account lockout after 5 failures;
  anti-enumeration (uniform messages, response-time equalization).
- **MFA (TOTP + WebAuthn) mandatory for financially-risky roles** (role list D-14);
  SSO/SCIM prepared, federated later (Phase 4).
- Access tokens ≤ 15 min; refresh rotation with theft detection (reuse revokes the
  chain); API keys hashed, scoped, IP-allowlisted, ≤ 12-month expiry.
- **RBAC** `resource.action` + scope (company/branch/warehouse membership);
  permission matrix per role tested (zero gaps); permission cache invalidated ≤ 5 s
  via events.
- **SoD** six minimum conflict pairs enforced at submit and approve (Stage 2 §8);
  exceptions ≤ 90 days, MFA, audited, never default.
- Frontend gating = UX affordance only; **backend is the boundary**.

## 3. Data Protection & UU PDP (UU No. 27/2022)

- **Indonesian data residency** — Jakarta region from day one; tenant data never
  replicated outside region.
- **AES-256 at rest, TLS 1.3 in transit** (SEC-001); personal data columns
  encrypted (AES-256-GCM via KMS); bank accounts encrypted + masked in UI
  (HCM BR-HCM-011 dual verification for changes); payslips masked with read-audit.
- Data-subject rights workflows (export, correct, delete with retention rules);
  tenant self-service full export before termination; deletion certificate after
  the 90-day window (D-13/D-17 procedure open — legal review).
- Pseudonymization on offboarding must preserve audit hash-chain validity (S6 AR-025
  — design required before GA).

## 4. Secrets Management (ADR-041)

- **Four-tier model with envelope encryption for LLM provider keys.**
- **SOPS + age now, evolving toward Vault**; API keys for LLMs AES-256-encrypted
  server-side, **never echoed back to any UI** (ADR-009).
- Frontend never ships secrets; `.env.example` files contain placeholders only.
- Never log secrets, tokens, or personal payloads; audit log masking rules.

## 5. Application Security

- **Input validation at every boundary**: Pydantic (API), Zod (frontend runtime
  schema validation), DB constraints as the final layer.
- **Safe file handling** (SEC-004): type/size validation (frontend 5 MB default),
  content-type allowlists, presigned URLs for storage, no executable uploads.
- **Rate limiting** (3 tiers) + brute-force protection + lockouts.
- **Webhooks outbound HMAC-signed** (ADR-030) with retry/DLQ/replay.
- **Error hygiene**: no stack traces, SQL, tokens, or internals in any response —
  `utils/errors.ts` (implemented, tested) and the RFC 7807 `AVG-*` catalog keep this
  true; correlation ids are the safe debugging channel.
- **Audit trail** (ADR-018/028): append-only, per-tenant SHA-256 hash chain, daily
  verification + Merkle checkpoints, `change_log` never pruned; audit access itself
  audited; superadmin break-glass = four-eyes, time-boxed, read-only, tenant notified.
- Security testing: SAST/DAST continuous (CI), dependency auditing (npm audit now,
  pip-audit/SBOM with backend), pre-GA external pentest (RLS, IAM, SoD bypass, audit
  manipulation), bug bounty post-GA (proposal).
- Compliance targets: UU PDP now; ISO 27001 year two; SOC 2 Type II readiness Phase 4.

## 6. AI Security (Wisdom Engine)

- Architectural (not prompt-based) enforcement: tools run as the calling user; write
  tools produce drafts into the approval workflow only; NLQ through the registered
  semantic layer (allowlist, LIMIT, timeout, DDL/DML rejected — ADR-043); RAG tenant
  filter at the vector-store query level.
- Threat model handled: prompt injection, data exfiltration (DLP output filters,
  response-size limits), tool abuse (capability scoping + human confirmation),
  insecure retrieval, cost abuse (per-tenant daily budget, circuit breaker).
- 12 extreme AI security scenarios are part of the Stage-6 test suite (AR-008 maps
  them to concrete TCs with thresholds).
- AI is never the single path of a core feature (graceful degradation).

## 7. Frontend Security Rules (today)

1. No secrets in source; no tokens in URLs; localStorage use documented (access
   token + session keys) with the storage-medium review scheduled for the first
   backend integration PR.
2. All external input schema-validated (Zod) before use; API errors normalized
   through `utils/errors.ts` (masking verified by unit tests).
3. `v-html` only for the Tiptap editor's own model; never on untrusted strings.
4. Clipboard/print utilities never carry credentials; mock demo data is synthetic
   (fictional canon companies/personas — no real personal data).
5. Dependency hygiene: lockfile-only installs; audit findings triaged as `security`
   issues; known advisories documented in `frontend/AVERRO_SECURITY_AUDIT.md`.

## 8. Never List (security-specific)

Never trust client-supplied tenant identifiers · never bypass RLS or use owner/super
roles at runtime · never weaken SoD/approval/period controls for convenience ·
never let AI approve or post autonomously · never echo LLM keys to the UI · never
log personal payloads in clear · never disable the isolation suite to make CI green ·
never skip the pentest gate before GA.
