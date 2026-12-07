import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import create_access_token
from app.db.base import Base
from app.db.session import get_db
from app.main import app


@pytest.fixture
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app, base_url="https://testserver") as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def register(client, email):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Academy Owner",
            "email": email,
            "password": "secure-password-123",
            "institute_name": "Test Academy",
        },
    )
    assert response.status_code == 201
    assert response.json() == {"authenticated": True}
    assert "httponly" in response.headers["set-cookie"].lower()

    profile = client.get("/api/v1/auth/me")
    assert profile.status_code == 200
    token = create_access_token(profile.json()["id"])
    headers = {"Authorization": f"Bearer {token}"}
    workspaces = client.get("/api/v1/institutes", headers=headers)
    assert workspaces.status_code == 200
    institute_id = workspaces.json()[0]["institute_id"]
    headers["X-Institute-ID"] = institute_id
    return headers, institute_id


def test_registration_creates_http_only_cookie_session(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Cookie Owner",
            "email": "cookie@example.com",
            "password": "secure-password-123",
            "institute_name": "Cookie Academy",
        },
    )
    assert response.status_code == 201
    assert response.json() == {"authenticated": True}
    assert "access_token=" in response.headers["set-cookie"]
    assert "httponly" in response.headers["set-cookie"].lower()
    assert client.get("/api/v1/auth/me").status_code == 200


def test_cookie_authenticated_mutations_require_csrf(client):
    register(client, "csrf@example.com")
    csrf_token = client.cookies.get("csrf_token")
    workspaces = client.get("/api/v1/institutes")
    institute_id = workspaces.json()[0]["institute_id"]
    headers = {"X-Institute-ID": institute_id}

    blocked = client.post(
        "/api/v1/leads",
        headers=headers,
        json={"full_name": "Blocked Student"},
    )
    assert blocked.status_code == 403
    assert blocked.json()["detail"] == "CSRF validation failed"

    allowed = client.post(
        "/api/v1/leads",
        headers={**headers, "X-CSRF-Token": csrf_token},
        json={"full_name": "Allowed Student"},
    )
    assert allowed.status_code == 201


def test_staff_cannot_manage_courses(client):
    owner_headers, institute_id = register(client, "owner3@example.com")
    staff_headers, _ = register(client, "staff3@example.com")

    add_member = client.post(
        "/api/v1/institutes/current/members",
        headers=owner_headers,
        json={"email": "staff3@example.com", "role": "staff"},
    )
    assert add_member.status_code == 201

    staff_headers["X-Institute-ID"] = institute_id
    response = client.post(
        "/api/v1/courses",
        headers=staff_headers,
        json={"name": "Science"},
    )
    assert response.status_code == 403

    lead_response = client.post(
        "/api/v1/leads",
        headers=staff_headers,
        json={"full_name": "Student Staff"},
    )
    assert lead_response.status_code == 201
