"""Unit tests for the system segment, correlation id and error contract."""

from __future__ import annotations

from fastapi.testclient import TestClient

HEALTH_URL = "/api/v1/system/health"
READINESS_URL = "/api/v1/system/readiness"


def test_health_reports_ok(client: TestClient) -> None:
    response = client.get(HEALTH_URL)

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["environment"] == "test"
    assert body["version"]


def test_response_always_carries_a_request_id(client: TestClient) -> None:
    response = client.get(HEALTH_URL)

    assert response.headers.get("x-request-id")


def test_inbound_request_id_is_echoed(client: TestClient) -> None:
    response = client.get(HEALTH_URL, headers={"X-Request-ID": "corr-123"})

    assert response.headers["x-request-id"] == "corr-123"


def test_unsafe_request_id_is_replaced(client: TestClient) -> None:
    response = client.get(HEALTH_URL, headers={"X-Request-ID": "bad value\n"})

    assert response.headers["x-request-id"] != "bad value\n"


def test_unknown_route_returns_problem_details(client: TestClient) -> None:
    response = client.get("/api/v1/does-not-exist")

    assert response.status_code == 404
    body = response.json()
    assert body["code"] == "AVG-SYS-0404"
    assert body["status"] == 404
    assert body["instance"] == "/api/v1/does-not-exist"


def test_readiness_degrades_without_database(client: TestClient) -> None:
    response = client.get(READINESS_URL)

    assert response.status_code == 503
    body = response.json()
    assert body["status"] == "degraded"
    assert body["checks"]["database"] is False


def test_openapi_document_is_served(client: TestClient) -> None:
    response = client.get("/api/v1/openapi.json")

    assert response.status_code == 200
    assert response.json()["info"]["title"] == "Averro ERP Suite API"
