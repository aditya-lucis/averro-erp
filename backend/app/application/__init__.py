"""Application layer — use cases. Each use case owns its transaction boundary.

Empty in the foundation scaffold: use cases (``PostSalesInvoice``,
``CloseAccountingPeriod``, …) arrive with their bounded contexts. This package
must exist so the layered import-linter contract can anchor
``app.api → app.application → app.infrastructure → app.domain`` (AGENTS.md §2).
"""
