from datetime import datetime, timedelta, timezone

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
def client():
    reset_rate_limit_state()
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    testing_session = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = testing_session()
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


def create_workspace(client: TestClient, email: str) -> tuple[dict, str]:
    registered = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Workspace Owner",
            "email": email,
            "password": "secure-password-123",
            "institute_name": f"Academy {email}",
        },
    )
    assert registered.status_code == 201
    profile = client.get("/api/v1/auth/me")
    token = create_access_token(profile.json()["id"])
    headers = {"Authorization": f"Bearer {token}"}
    workspaces = client.get("/api/v1/institutes", headers=headers)
    institute_id = workspaces.json()[0]["institute_id"]
    headers["X-Institute-ID"] = institute_id
    return headers, institute_id


def test_other_workspace_cannot_read_update_or_delete_leads(client):
    owner_headers, _ = create_workspace(client, "tenant-a@example.com")
    other_headers, _ = create_workspace(client, "tenant-b@example.com")

    created = client.post(
        "/api/v1/leads",
        headers=owner_headers,
        json={"full_name": "Private Student"},
    )
    assert created.status_code == 201
    lead_id = created.json()["id"]

    assert client.get(f"/api/v1/leads/{lead_id}", headers=other_headers).status_code == 404
    assert client.patch(
        f"/api/v1/leads/{lead_id}",
        headers=other_headers,
        json={"full_name": "Tampered Student"},
    ).status_code == 404
    assert client.delete(
        f"/api/v1/leads/{lead_id}",
        headers=other_headers,
    ).status_code == 404

    still_there = client.get(f"/api/v1/leads/{lead_id}", headers=owner_headers)
    assert still_there.status_code == 200
    assert still_there.json()["full_name"] == "Private Student"


def test_other_workspace_cannot_update_followups_or_use_foreign_course(client):
    owner_headers, _ = create_workspace(client, "followup-a@example.com")
    other_headers, _ = create_workspace(client, "followup-b@example.com")

    course = client.post(
        "/api/v1/courses",
        headers=owner_headers,
        json={"name": "Private Course"},
    )
    assert course.status_code == 201

    lead = client.post(
        "/api/v1/leads",
        headers=owner_headers,
        json={"full_name": "Follow-up Student"},
    )
    assert lead.status_code == 201

    followup = client.post(
        "/api/v1/followups",
        headers=owner_headers,
        json={
            "lead_id": lead.json()["id"],
            "assigned_to_id": owner_headers["Authorization"].removeprefix("Bearer "),
            "title": "Call the student",
            "due_at": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
        },
    )
    # The API expects a user UUID, not an access token. Resolve the owner from
    # the authenticated profile and create the follow-up with that ID.
    if followup.status_code == 422:
        profile = client.get("/api/v1/auth/me", headers=owner_headers)
        followup = client.post(
            "/api/v1/followups",
            headers=owner_headers,
            json={
                "lead_id": lead.json()["id"],
                "assigned_to_id": profile.json()["id"],
                "title": "Call the student",
                "due_at": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
            },
        )
    assert followup.status_code == 201

    assert client.patch(
        f"/api/v1/followups/{followup.json()['id']}",
        headers=other_headers,
        json={"title": "Cross-tenant modification"},
    ).status_code == 404

    rejected = client.post(
        "/api/v1/leads",
        headers=other_headers,
        json={"full_name": "Foreign Course Student", "course_id": course.json()["id"]},
    )
    assert rejected.status_code == 404
