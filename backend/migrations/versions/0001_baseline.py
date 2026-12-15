"""baseline — establishes the Alembic revision chain and the RLS convention

Revision ID: 0001_baseline
Revises:
Create Date: 2026-12-14

This is the foundation baseline. It creates **no** business tables (there is no
ERP domain yet). It exists so that:

  * ``alembic upgrade head`` / ``alembic downgrade base`` are verified from day
    one (AGENTS.md §14, item 7), and
  * the first table-bearing revision (0002+) has a stable parent.

Convention enforced from the very next revision (AGENTS.md §8, database
standards): every tenant-scoped table carries ``tenant_id uuid NOT NULL``, enables
``ROW LEVEL SECURITY`` and uses the policy predicate

    USING (tenant_id = current_setting('averro.tenant_id')::uuid)

with the tenant set per transaction from verified JWT claims (``SET LOCAL``).
"""

from __future__ import annotations

from collections.abc import Sequence

revision: str = "0001_baseline"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """No-op baseline — the revision chain starts here."""


def downgrade() -> None:
    """No-op baseline — nothing to reverse."""
