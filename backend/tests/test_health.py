from app.main import app, health_check


def test_health_endpoint_returns_ok() -> None:
    assert health_check() == {"status": "ok"}


def test_medication_routes_are_registered() -> None:
    paths = app.openapi()["paths"]

    assert "/api/v1/medications" in paths
    assert "/api/v1/medications/{medication_id}/dose-logs" in paths
    assert "/api/v1/medication-dose-logs" in paths
