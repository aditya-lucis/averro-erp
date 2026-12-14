# Documentation Map — Averro ERP Suite

| Document | Purpose |
|---|---|
| **`/AGENTS.md`** | The engineering constitution — read it first |
| `/README.md` | Repository quickstart & map |
| architecture/**SYSTEM_OVERVIEW.md** | Product shape, architecture, data flow, roadmap context |
| architecture/**PROJECT_STRUCTURE.md** | Monorepo layout, domain boundaries, future backend structure |
| architecture/**DOCUMENTATION_TRACEABILITY.md** | Requirement → source-document → implementation map; conflict & gap registers |
| engineering/**TOOLCHAIN.md** | Approved tools, commands, statuses, selection policy |
| engineering/**GITHUB_WORKFLOW.md** | Plan-first / issue-first / approval / validation / closure process |
| standards/**CODING_STANDARDS.md** | Mandatory practices & prohibited patterns |
| database/**DATABASE_TRANSACTION_STANDARDS.md** | ACID, boundaries, locking, idempotency, migrations, review checklist |
| components/**COMPONENT_REGISTRY.md** | Complete reusable component/service/composable inventory |
| decisions/**ADR-REGISTER.md** | All 46 ADRs — 38 Accepted / 8 Proposed, separately listed |
| decisions/**ADR-TEMPLATE.md** | Template for new ADRs |
| modules/**MODULE_OVERVIEW.md** | The 8 modules + Wisdom Engine + Admin; cross-module dependencies |
| api/**API_INTEGRATION_GUIDELINES.md** | Frontend↔FastAPI conventions, gap register |
| security/**SECURITY_BASELINE.md** | Tenancy, IAM, UU PDP, secrets, AI security |
| testing/**TESTING_STRATEGY.md** | Current verified state + mandatory strategy |
| release/**RELEASE_CHECKLIST.md** | Packaging & release verification checklist |
| `/AVERRO_PACKAGE_VALIDATION_REPORT.md` | This package's verification evidence |
| `frontend/docs/*` (8 files) | Frontend implementation documents (architecture, theme, personalization, migration, component library, replaced components) |
| `frontend/AVERRO_*.md` (4 files) | QA audit, security audit, test report, release notes (release history) |
| `/contracts/README.md` | API contract boundary + gap register (backend pending) |

**Reading order for a new agent:** AGENTS.md → SYSTEM_OVERVIEW.md →
PROJECT_STRUCTURE.md → COMPONENT_REGISTRY.md → GITHUB_WORKFLOW.md →
DATABASE_TRANSACTION_STANDARDS.md → the module document relevant to your task.
