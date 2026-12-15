"""Averro ERP Suite — FastAPI application package (modular monolith, ADR-001).

Layers with strictly one-way dependencies (AGENTS.md §2, enforced by
import-linter via `.importlinter`):

    app.api             → HTTP layer: routers, request/response models, authn,
                          idempotency; NO business logic
    app.application     → use cases; they OWN the transaction boundary (Class A/B/C)
    app.infrastructure  → SQLAlchemy repositories, adapters, workers (ADR-022)
    app.domain          → pure entities & rules, framework-free
    app.shared          → cross-context kernels (config, errors, context, logging)

This package is the *foundation scaffold*: runnable and standards-aligned, with
no ERP business domain yet (see Issue #1 / the setup phase).
"""

__version__ = "0.0.0"
