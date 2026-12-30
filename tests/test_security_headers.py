from fastapi.testclient import TestClient

from app.main import app


def test_security_headers_are_present_on_successful_responses():
    response = TestClient(app, base_url="https://testserver").get("/health")

    assert response.status_code == 200
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert response.headers["x-permitted-cross-domain-policies"] == "none"
    assert response.headers["cross-origin-resource-policy"] == "same-origin"
    assert response.headers["strict-transport-security"] == (
        "max-age=31536000; includeSubDomains"
    )
    assert response.headers["cache-control"] == "no-store"


def test_security_headers_are_present_on_rejected_origins():
    response = TestClient(app, base_url="https://testserver").post(
        "/api/v1/auth/logout",
        headers={"Origin": "https://untrusted.example"},
    )

    assert response.status_code == 403
    assert response.headers["x-frame-options"] == "DENY"
    assert response.headers["strict-transport-security"].startswith("max-age=")
