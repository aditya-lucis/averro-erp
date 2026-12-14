# CLAUDE.md — Agent Adapter for the Averro ERP Suite Repository

**Read `/AGENTS.md` first — it is the canonical engineering constitution for this
project.** This adapter adds only Claude-specific guidance and deliberately restates
no rules; if anything here seems to conflict with AGENTS.md, AGENTS.md wins.

## Non-negotiables (pointers, not restatements)

- Before ANY code change: plan + GitHub issue + user approval — `docs/engineering/GITHUB_WORKFLOW.md`.
- Reuse before create — `docs/components/COMPONENT_REGISTRY.md`.
- Database work — `docs/database/DATABASE_TRANSACTION_STANDARDS.md`.
- API work — `docs/api/API_INTEGRATION_GUIDELINES.md` and `contracts/README.md` (gap register).
- Validation gates & honest reporting — `docs/testing/TESTING_STRATEGY.md` §2,
  `docs/engineering/TOOLCHAIN.md` §6.

## Claude-specific working notes

1. **Run gates in `frontend/`** (`cd frontend && npm ci && npm run typecheck && npm run lint && npm run test:unit && npm run test:e2e && npm run build`) and paste real
   output summaries — never claim results you did not produce in this session.
2. Use Todo/plan tracking for multi-step work; keep each task inside the approved scope.
3. For GitHub operations, verify `gh auth status` first; if unauthenticated, produce
   the ready-to-paste issue draft and say exactly what is missing. Never fabricate
   issue/PR numbers.
4. The approved stack is fixed (Vue 3 + TS + Tailwind 4 / FastAPI + PostgreSQL);
   stack changes need an ADR — see `docs/decisions/ADR-REGISTER.md`.
5. Bahasa Indonesia is the product's primary UI language; engineering documentation
   is English. Keep user-facing strings bilingual via vue-i18n keys.
