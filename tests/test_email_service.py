import json

from app.core.config import settings
from app.services import email


class FakeResponse:
    status = 200

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, traceback):
        return False


def test_email_is_skipped_when_provider_is_not_configured(monkeypatch):
    monkeypatch.setattr(settings, "RESEND_API_KEY", None)
    monkeypatch.setattr(settings, "EMAIL_FROM", None)

    assert email.send_transactional_email(
        "staff@example.com",
        "Test",
        "Test message",
    ) is False


def test_resend_email_request_uses_configured_sender(monkeypatch):
    captured = {}

    def fake_urlopen(request, timeout):
        captured["request"] = request
        captured["timeout"] = timeout
        return FakeResponse()

    monkeypatch.setattr(settings, "RESEND_API_KEY", "re_test_key")
    monkeypatch.setattr(settings, "EMAIL_FROM", "Admissions <noreply@example.com>")
    monkeypatch.setattr(email, "urlopen", fake_urlopen)

    sent = email.send_transactional_email(
        "staff@example.com",
        "Lead assigned",
        "A new lead was assigned.",
    )

    assert sent is True
    assert captured["timeout"] == 10
    assert captured["request"].get_header("Authorization") == "Bearer re_test_key"
    payload = json.loads(captured["request"].data.decode("utf-8"))
    assert payload["to"] == ["staff@example.com"]
    assert payload["from"] == "Admissions <noreply@example.com>"
