# RELEASE & PACKAGING CHECKLIST — Averro ERP Suite

Used for every release zip, milestone cut, and the fullstack foundation package.
**Every box must be verified, not assumed; evidence is pasted into the validation
report.**

---

## 1. Source & Functionality Verification

- [ ] All expected source files present (240 files in `frontend/src/` for the
      approved app; compare file counts vs the approved baseline before/after changes).
- [ ] All 8 business modules represented + Wisdom Engine (11 pages) + Admin (18 pages).
- [ ] Shared component systems present (ui 44 + select core, data, domain, feedback,
      layout, panel, dashboard, settings, charts).
- [ ] Personalization engine + theme engine present (schema/store/adapter/migration,
      9 presets, custom builder).
- [ ] Routing & permission-aware navigation intact (registry + guards + nav model).
- [ ] API abstractions intact (`api/` facade + mock; http adapter contract).
- [ ] No accidental source deletion or silent functionality removal (diff review
      against the approved baseline; `REPLACED_COMPONENTS.md` pattern requires a
      consolidation entry).

## 2. Gate Verification (all must be executed in the packaging session)

- [ ] `npm ci` succeeds from the lockfile (clean copy).
- [ ] `npm run typecheck` — 0 errors.
- [ ] `npm run lint` — 0 errors (warnings inventoried).
- [ ] `npm run test:unit` — full pass (record count: 185 at v1.0.0).
- [ ] `npm run test:e2e` — full pass (record count: 22 at v1.0.0).
- [ ] `npm run build` — production build succeeds; note bundle facts (lazy chunks,
      three/tiptap isolation).
- [ ] Any regression found during gates is FIXED and all gates re-run (e.g. the
      sidebar auto-expand race in this release — see validation report).

## 3. Package Content Verification

- [ ] `package-lock.json` included (reproducible install verified on a clean copy).
- [ ] `.env.example` files contain safe placeholders only.
- [ ] Documentation complete: `AGENTS.md`, all `docs/**` deliverables, frontend
      implementation docs, ADR register, traceability matrix.
- [ ] GitHub workflow file present and consistent with the toolchain.
- [ ] Agent adapters present (`CLAUDE.md`, `.github/copilot-instructions.md`) and
      referencing (not duplicating) `AGENTS.md`.

## 4. Exclusion Verification (never include)

- [ ] `node_modules/`, `dist/`, `test-results/`, `playwright-report/`, `coverage/`,
      `.vite/`, caches.
- [ ] `.git/` history, `.env`, `.env.local`, any real credentials, LLM keys.
- [ ] OS junk (`.DS_Store`), IDE dirs, temporary artifacts, `scripts/extracted-docs/`
      style working folders.
- [ ] No backend code pretending to be an ERP implementation. The `backend/`
      foundation scaffold (health/readiness, RFC 7807 errors, Alembic baseline, CI)
      is real and may ship; it must never be described as ERP domain functionality.

## 5. Integrity & Reproducibility

- [ ] ZIP created from the verified tree; archive listing reviewed (spot-check file
      count and no excluded paths).
- [ ] Clean-room check: extract the ZIP to a fresh directory → `npm ci` →
      `npm run build` succeeds (recorded in the release notes).
- [ ] Checksum recorded alongside the artifact for traceability.

## 6. Honesty Requirements in the Release Notes

- [ ] Verified vs inferred vs pending clearly separated.
- [ ] Known limitations listed (e.g. http mode untested end-to-end, stylistic lint
      warnings, registered contract gaps).
- [ ] No fabricated metrics; no claims of documentation read that was not read.
