import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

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
    with TestClient(app) as test_client:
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
    token = response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    workspaces = client.get("/api/v1/institutes", headers=headers)
    assert workspaces.status_code == 200
    institute_id = workspaces.json()[0]["institute_id"]
    headers["X-Institute-ID"] = institute_id
    return headers, institute_id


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
