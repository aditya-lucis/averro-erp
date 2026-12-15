"""Logging configuration — stdout logging for the API tier.

Kept intentionally minimal for the foundation; structured/JSON logging with
PII masking (UU PDP, AGENTS.md §10) is introduced with the observability work.
"""

from __future__ import annotations

import logging
import sys

from app.shared.config import Settings


def configure_logging(settings: Settings) -> None:
    """Configure root logging once, at application startup."""
    logging.basicConfig(
        level=settings.log_level.upper(),
        format="%(asctime)s %(levelname)-5s %(name)s %(message)s",
        stream=sys.stdout,
        force=True,
    )
