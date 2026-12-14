# GITHUB WORKFLOW — Plan-First, Issue-First Engineering Process

**This is the process law of the Averro project.** It operationalizes AGENTS.md §6.
GitHub is the **central work-tracking system**: if it is not in GitHub, it is not
approved work.

---

## 1. The Absolute Rule

> **No implementation code before (1) an implementation plan and (2) a GitHub Issue.**
> After planning: user approval. After implementation: validation. Then closure.
> No exceptions for features, bug fixes, refactors, database/schema changes, API
> changes, infrastructure, security, UI, or performance work.
>
> Documentation-only changes may use a lighter flow, but still require an issue when
> they touch approved architecture or technical decisions.

---

## 2. The Seven Steps

### STEP 1 — Understand the task (no coding)
Read the request → identify affected modules → read the relevant source documents via
`docs/architecture/DOCUMENTATION_TRACEABILITY.md` → inspect existing implementation →
search `docs/components/COMPONENT_REGISTRY.md` for reusable parts → identify
dependencies and regression risks. **Use the registry before writing anything.**

### STEP 2 — Prepare the implementation plan
Mandatory sections (a plan missing any section is returned):

- Objective
- Business requirement (source-doc ID: FR/BR/ADR/epic)
- Technical requirement
- Affected modules / expected files
- Existing components to reuse (registry names)
- New components/services required
- API changes
- Database changes — **transaction boundary + consistency class (A/B/C)**
- Security implications
- Test strategy
- Acceptance criteria
- Risks & dependencies
- Estimated complexity (S/M/L + SP)

Break complex work into small tasks. Complex database/financial work must enumerate
which of the 15 transaction-review checklist questions apply
(`docs/database/DATABASE_TRANSACTION_STANDARDS.md` §15).

### STEP 3 — Create the GitHub Issue (before code)
**Verify access first:** `gh auth status`. If unauthenticated or the repo is not
wired yet — **do not pretend.** Prepare the full issue draft (template below), state
plainly what access is missing, and wait. Never invent an issue number or URL.

Issue template (every field mandatory):

```markdown
Title: [<module>] <imperative summary>

## Background
<business context + source docs (IDs)>
## Problem statement
<what is wrong / what is needed>
## Proposed solution
<technical approach, transaction boundary & class, consistency strategy>
## Scope
<in scope bullets>
## Out of scope
<explicit non-goals>
## Affected modules
## Reusable components involved
<from COMPONENT_REGISTRY.md>
## Database / API impact
<schema, migrations, contracts; transaction & rollback considerations>
## Security considerations
<tenant isolation, permissions, secrets, UU PDP if personal data>
## Acceptance criteria
<testable statements>
## Test requirements
<which suites/scenarios; DB transaction scenarios if data touched>
## Dependencies
<blocked-by / blocking>
## Definition of Done
<the 10 DoD items that apply — AGENTS.md §14>
```

**Labels:** `feature | bug | refactor | security | database | frontend | backend |
architecture | documentation` and `priority-critical | priority-high | priority-medium |
priority-low`. Add module labels (e.g. `finance`, `inventory`) when repo conventions
exist — reuse existing label sets, do not invent parallel vocabularies.

### STEP 4 — Present the plan & issue to the user
Present: summary, plan, **issue URL + number**, expected file changes, risks,
database impact + transaction strategy, test strategy. **Wait for explicit approval.**
If approval is not given, stop; iterate on the plan, not the code.

### STEP 5 — Implement only the approved plan
Stay in scope; reuse registry components; no unrelated changes. **If implementation
reveals a significant scope or architecture change: STOP → update plan → update or
create the issue → request approval again.**

### STEP 6 — Validate (run and report truthfully)
Frontend: `npm run typecheck`, `npm run lint`, `npm run test:unit`,
`npm run test:e2e`, `npm run build` (all in `frontend/`).
Backend (when it exists): ruff, mypy, pytest (unit + real-PostgreSQL integration
incl. the 10 transaction scenarios), import-linter, alembic up/down checks.
Paste actual outputs/summaries. **Never report an unexecuted test as passed.**

### STEP 7 — Report and close the loop
Deliver: change summary, files changed, issue reference, tests executed + results,
known limitations, documentation updates (registry/ADR/module docs), suggested
follow-ups (each becoming its own issue). Update the GitHub issue with the outcome.
**Do not close the issue until acceptance criteria and DoD are satisfied.**

---

## 3. Branching & Commits

- Branch from the default branch: `feat/<issue>-<slug>`, `fix/<issue>-<slug>`,
  `refactor/<issue>-<slug>`, `docs/<issue>-<slug>`, `chore/<issue>-<slug>`.
- **Conventional Commits**: `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`,
  `test:`, `perf:`; footer `Refs #N` (work) / `Fixes #N` (closes on merge).
- Small, reviewable commits; no merge commits on feature branches (rebase onto
  default before PR); never commit secrets, build artifacts, or lockfile drift.
- Never force-push the shared default branch.

## 4. Pull Requests

- One PR per issue; PR description links the issue, restates the transaction
  checklist answers (if DB writes), and lists executed gates with real results.
- CI must be green before review (`frontend-ci.yml`: typecheck → lint → unit → build;
  e2e job).
- **Dual review** (two approvals) for critical zones: accounting engine, costing,
  tax, tenant isolation, authentication, migrations. Single review elsewhere.
- No self-approval; approval means the reviewer ran/inspected the claimed gates.
- Merge via squash or merge-commit per repo convention — record the convention once
  in the repo settings and keep it.

## 5. Issue Hygiene

- New work starts from an issue; emergencies follow "hotfix path": open the issue
  immediately (even during the fix), label `bug` + `priority-critical`, then the
  normal flow retroactively documents plan/validation.
- Issues are closed by acceptance criteria, not by calendar or mood.
- Reopened issues must state which criterion regressed.
- Open questions inside issues are tracked as `UD-*`-style decisions when they block
  (see `docs/decisions/ADR-REGISTER.md` for the live registers).

## 6. Agent-Specific Rules (AI Coding Agents)

1. Verify authentication before any GitHub operation: `gh auth status`; never assume
   repo access, never fabricate issue/PR creation, never fabricate CI results.
2. Never push directly to the default branch; always work through a branch + PR.
3. If you cannot create the issue, produce the ready-to-paste draft and say exactly:
   "GitHub access missing: <reason>".
4. Distinguish in every report: verified (you ran it) vs. inferred vs. proposed.
5. Link every commit and PR to its issue number; a PR without an issue link fails review.

## 7. Definition of Done (shared contract)

See AGENTS.md §14. The PR cannot merge until every applicable item holds; the issue
cannot close until its acceptance criteria are demonstrably met (test evidence in
the issue or linked PR).
