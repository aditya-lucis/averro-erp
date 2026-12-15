"""Shared pytest fixtures.

The foundation tests exercise the application factory and error handling without a
database: readiness deliberately reports ``degraded`` when the database is
unreachable, so the suite is hermetic and CI-friendly.
"""

from __future__ import annotations

from collections.abc import Iterator

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.main import create_app
from app.shared.config import Settings

# An unroutable port keeps the readiness probe deterministic (fails fast) and
# independent of whether a local PostgreSQL happens to be running.
_TEST_DATABASE_URL = "postgresql+asyncpg://averro_app:change-me@127.0.0.1:59999/averro_test"


@pytest.fixture
def settings() -> Settings:
    return Settings(environment="test", database_url=_TEST_DATABASE_URL)


@pytest.fixture
def app(settings: Settings) -> FastAPI:
    return create_app(settings)


@pytest.fixture
def client(app: FastAPI) -> Iterator[TestClient]:
    with TestClient(app) as test_client:
        yield test_client
