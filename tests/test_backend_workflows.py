import csv
import io

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.rate_limit import reset_rate_limit_state
from app.core.security import create_access_token
from app.db.base import Base
from app.db.session import get_db
from app.main import app


@pytest.fixture
def client(monkeypatch):
    reset_rate_limit_state()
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

    def test_email_delivery(db, user):
        # These workflow tests exercise the downstream app, not the mail provider.
        user.is_email_verified = True
        db.commit()
        return True

    monkeypatch.setattr("app.modules.auth.router.issue_email_verification", test_email_delivery)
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
    assert response.json() == {"message": "Verification code sent"}

    login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "secure-password-123"},
    )
    assert login.status_code == 200
    assert "httponly" in login.headers["set-cookie"].lower()

    profile = client.get("/api/v1/auth/me")
    assert profile.status_code == 200
    token = create_access_token(profile.json()["id"])
    headers = {"Authorization": f"Bearer {token}"}
    workspaces = client.get("/api/v1/institutes", headers=headers)
    assert workspaces.status_code == 200
    institute_id = workspaces.json()[0]["institute_id"]
    headers["X-Institute-ID"] = institute_id
    return headers, institute_id


def test_registration_requires_email_verification_before_session(client):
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
    assert response.json() == {"message": "Verification code sent"}
    assert "access_token=" not in response.headers.get("set-cookie", "")

    login = client.post(
        "/api/v1/auth/login",
        json={"email": "cookie@example.com", "password": "secure-password-123"},
    )
    assert login.status_code == 200
    assert "access_token=" in login.headers["set-cookie"]
    assert "httponly" in login.headers["set-cookie"].lower()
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


def test_registration_creates_workspace_and_owner(client):
    headers, institute_id = register(client, "owner@example.com")
    response = client.get("/api/v1/institutes/current", headers=headers)
    assert response.status_code == 200
    assert response.json()["institute_id"] == institute_id
    assert response.json()["role"] == "owner"


def test_lead_and_course_are_scoped_to_workspace(client):
    owner_headers, owner_institute = register(client, "owner1@example.com")
    other_headers, _ = register(client, "owner2@example.com")

    course_response = client.post(
        "/api/v1/courses",
        headers=owner_headers,
        json={"name": "Mathematics"},
    )
    assert course_response.status_code == 201
    course_id = course_response.json()["id"]

    lead_response = client.post(
        "/api/v1/leads",
        headers=owner_headers,
        json={
            "full_name": "Student One",
            "email": "student@example.com",
            "course_id": course_id,
            "source": "website",
        },
    )
    assert lead_response.status_code == 201
    lead_id = lead_response.json()["id"]

    cross_workspace_read = client.get(
        f"/api/v1/leads/{lead_id}",
        headers=other_headers,
    )
    assert cross_workspace_read.status_code == 404

    cross_workspace_course = client.post(
        "/api/v1/leads",
        headers=other_headers,
        json={"full_name": "Student Two", "course_id": course_id},
    )
    assert cross_workspace_course.status_code == 404

    assert lead_response.json()["institute_id"] == owner_institute


def test_csv_export_neutralizes_spreadsheet_formulas(client):
    headers, _ = register(client, "csv-security@example.com")
    created = client.post(
        "/api/v1/leads",
        headers=headers,
        json={
            "full_name": " =1+1",
            "email": "+malicious@example.com",
            "phone": "@SUM(1,1)",
            "source": "website",
            "notes": "\t=2+2",
        },
    )
    assert created.status_code == 201

    exported = client.get("/api/v1/leads/export/csv", headers=headers)
    assert exported.status_code == 200

    rows = list(csv.reader(io.StringIO(exported.text)))
    assert rows[1][0] == "' =1+1"
    assert rows[1][1] == "'+malicious@example.com"
    assert rows[1][2] == "'@SUM(1,1)"
    assert rows[1][5] == "'\t=2+2"


def test_readiness_endpoint_checks_database(client):
    response = client.get("/health/ready")

    assert response.status_code == 200
    assert response.json() == {"status": "ready", "database": "ok"}
