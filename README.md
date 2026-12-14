# Averro ERP Suite — Fullstack Engineering Foundation

**Where Wisdom Drives Business.** Multi-tenant, Indonesian-market SaaS ERP
(8 modules + Wisdom Engine AI + platform admin) for mid-sized businesses —
NetSuite-class breadth with automated Coretax-era tax compliance.

> **Status:** Approved frontend (all gates green) + fullstack engineering
> foundation. **Backend implementation has not started** — this package prepares
> the structure, contracts, and constitution future engineering must follow.
> No fabricated integration: in-browser demo data is always labeled DEMO.

## Quickstart (frontend)

```bash
cd frontend
npm ci
npm run dev          # http://localhost:3000 — demo mode (VITE_API_MODE=mock)
```

Demo accounts (mock mode): CFO `hendra.wibowo@majujaya.co.id` / `averro123`
(others in `frontend/README.md`). Or use the login-page account picker.

## Validation gates (all verified 2026-12-14 — see AVERRO_PACKAGE_VALIDATION_REPORT.md)

```bash
cd frontend
npm run typecheck    # 0 errors
npm run lint         # 0 errors (stylistic warnings tracked)
npm run test:unit    # 185/185 (11 spec files)
npm run test:e2e     # 22/22 (Playwright/Chromium)
npm run build        # production build
```

## Repository map

| Path | Content |
|---|---|
| **AGENTS.md** | Engineering constitution — **start here** |
| `frontend/` | The approved Vue 3 + TypeScript + Tailwind CSS 4 application (240 src files, 8 modules, personalization engine, design-token theming) |
| `docs/` | Architecture, engineering, standards, database, components, decisions, modules, API, security, testing, release documentation |
| `contracts/` | API contract boundary + gap register (OpenAPI arrives with the backend) |
| `.github/` | Frontend CI workflow + Copilot instructions adapter |

## Non-negotiables

1. **No code before a plan, a GitHub issue, and user approval.**
2. **Reuse before create** — the component registry is the inventory.
3. **Modular monolith** (ADR-001); PostgreSQL transactions are mandatory for
   atomicity; financial integrity is never weakened for UI convenience.
4. **Backend enforces** — frontend permission gating is UX affordance only.
5. **Honest reporting** — never claim a test/build/issue that was not really run/created.

Read `docs/README.md` for the full documentation map.
