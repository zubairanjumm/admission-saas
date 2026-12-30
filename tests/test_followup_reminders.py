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
def client(monkeypatch):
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

    def test_email_delivery(db, user):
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


def register_workspace(client: TestClient):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Reminder Owner",
            "email": "reminder-owner@example.com",
            "password": "secure-password-123",
            "institute_name": "Reminder Academy",
        },
    )
    assert response.status_code == 201
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "reminder-owner@example.com", "password": "secure-password-123"},
    )
    assert login.status_code == 200
    profile = client.get("/api/v1/auth/me").json()
    token = create_access_token(profile["id"])
    headers = {"Authorization": f"Bearer {token}"}
    workspace = client.get("/api/v1/institutes", headers=headers).json()[0]
    headers["X-Institute-ID"] = workspace["institute_id"]
    return headers, profile["id"]


def test_cron_endpoint_rejects_missing_or_invalid_secret(client, monkeypatch):
    monkeypatch.setattr("app.main.settings.CRON_SECRET", "test-cron-secret")
    assert client.get("/cron/followup-reminders").status_code == 401
    assert client.get(
        "/cron/followup-reminders",
        headers={"Authorization": "Bearer wrong-secret"},
    ).status_code == 401


def test_scheduled_reminders_send_once_and_create_in_app_notifications(
    client, monkeypatch
):
    from app.services import followup_reminders

    monkeypatch.setattr("app.main.settings.CRON_SECRET", "test-cron-secret")
    monkeypatch.setattr("app.main.settings.RESEND_API_KEY", "test-resend-key")
    monkeypatch.setattr("app.main.settings.EMAIL_FROM", "test@example.com")

    sent_emails = []

    def fake_send(to_email, subject, body):
        sent_emails.append((to_email, subject, body))
        return True

    monkeypatch.setattr(
        followup_reminders,
        "send_transactional_email",
        fake_send,
    )

    headers, user_id = register_workspace(client)
    lead = client.post(
        "/api/v1/leads",
        headers=headers,
        json={"full_name": "Reminder Student"},
    )
    assert lead.status_code == 201

    now = datetime.now(timezone.utc)
    followups = [
        {
            "title": "Due tomorrow",
            "due_at": (now + timedelta(hours=12)).isoformat(),
        },
        {
            "title": "Already overdue",
            "due_at": (now - timedelta(hours=2)).isoformat(),
        },
    ]
    for item in followups:
        created = client.post(
            "/api/v1/followups",
            headers=headers,
            json={
                "lead_id": lead.json()["id"],
                "assigned_to_id": user_id,
                **item,
            },
        )
        assert created.status_code == 201

    cron_headers = {"Authorization": "Bearer test-cron-secret"}
    first_run = client.get("/cron/followup-reminders", headers=cron_headers)
    assert first_run.status_code == 200
    assert first_run.json() == {"skipped": False, "sent": 2, "failed": 0}
    assert len(sent_emails) == 2

    second_run = client.get("/cron/followup-reminders", headers=cron_headers)
    assert second_run.status_code == 200
    assert second_run.json() == {"skipped": False, "sent": 0, "failed": 0}
    assert len(sent_emails) == 2

    notifications = client.get("/api/v1/notifications", headers=headers)
    reminder_notifications = [
        item for item in notifications.json()
        if item["title"] in {
            "Follow-up due within 24 hours",
            "Follow-up is overdue",
        }
    ]
    assert len(reminder_notifications) == 2
