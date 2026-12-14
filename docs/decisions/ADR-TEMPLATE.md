# ADR TEMPLATE — Architecture Decision Record

Copy this file to `docs/decisions/ADR-0NN-<short-name>.md`, fill every section, and
add the row to `ADR-REGISTER.md` in the same PR. An ADR without a decision-status
marker (`[DITETAPKAN]`/Proposed) is incomplete.

---

# ADR-0NN: <Title>

- **Date:** YYYY-MM-DD
- **Status:** Proposed | Accepted | Superseded by ADR-0MM
- **Decision label:** [DITETAPKAN] (binding) · [REKOMENDASI] · [ASUMSI] · [NEEDS VALIDATION]
- **Supersedes:** none | ADR-0XX (reason)
- **Related:** ADR-…, requirement IDs (FR/BR/TST/UD/OD), GitHub issue #N

## Context
What forces are at play — business requirement, constraint, team, regulation,
technology fact. Cite source documents with IDs. State what is *verified* vs *assumed*.

## Decision
The choice, stated in one imperative sentence, followed by the specifics an engineer
needs (boundaries, patterns, data types, naming).

## Alternatives considered
Each alternative + why it was rejected. (An ADR without rejected alternatives is a
rubber stamp.)

## Consequences
Positive, negative, and neutral effects; risks (register against the risk log);
what becomes harder later; enforcement mechanism (CI lint, review rule, DB constraint).

## Compliance checks
How adherence is verified (e.g. import-linter rule, CI gate, transaction test,
100-pattern isolation suite, WCAG contrast tests).

## References
Source documents (stage/section), discussion issue/PR links.
