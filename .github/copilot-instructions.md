# Copilot Instructions — Averro ERP Suite (adapter)

> **Canonical source: `/AGENTS.md`.** This file only adapts it for GitHub Copilot and
> intentionally adds no new rules. On any conflict, AGENTS.md governs.

Quick pointers for Copilot in this repo:

- **Before writing code**: follow the plan-first / issue-first workflow in
  `docs/engineering/GITHUB_WORKFLOW.md` (understand → plan → issue → approval).
- **Reuse mandatory**: check `docs/components/COMPONENT_REGISTRY.md` before creating
  any component/utility/service.
- **Stack (fixed)**: Vue 3 `<script setup>` + TypeScript + Tailwind CSS 4 + Pinia +
  TanStack Query + Zod; backend (future) FastAPI + SQLAlchemy 2 + Alembic +
  PostgreSQL. Changes require an ADR (`docs/decisions/`).
- **Database rules**: `docs/database/DATABASE_TRANSACTION_STANDARDS.md` —
  transactions mandatory, canonical lock order, no external calls inside transactions.
- **API rules**: `docs/api/API_INTEGRATION_GUIDELINES.md`; no invented contracts —
  gaps are registered in `contracts/README.md`.
- **Validate honestly**: `cd frontend && npm run typecheck && npm run lint && npm run test:unit && npm run test:e2e && npm run build` — report only what actually ran.
- **No hardcoded colors** (theme tokens), **no float money math**, **no business
  rules in components**, **no secrets in code**.
