from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from app.core import config
from app.services import email_verification


class FakeDB:
    def __init__(self, challenge):
        self.challenge = challenge
        self.deleted = False
        self.commits = 0

    def scalar(self, statement):
        return self.challenge

    def delete(self, value):
        self.deleted = True

    def commit(self):
        self.commits += 1


def test_verification_code_hash_is_keyed_and_not_plaintext(monkeypatch):
    monkeypatch.setattr(config.settings, "SECRET_KEY", "a" * 48)
    first = email_verification._code_hash("user-id", "123456")
    second = email_verification._code_hash("user-id", "654321")

    assert len(first) == 64
    assert first != "123456"
    assert first != second


def test_valid_code_verifies_user_and_consumes_challenge(monkeypatch):
    monkeypatch.setattr(config.settings, "SECRET_KEY", "a" * 48)
    user = SimpleNamespace(id="user-id", is_email_verified=False)
    challenge = SimpleNamespace(
        code_hash=email_verification._code_hash("user-id", "123456"),
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=5),
        attempts=0,
    )
    db = FakeDB(challenge)

    assert email_verification.verify_email_code(db, user, "123456") is True
    assert user.is_email_verified is True
    assert db.deleted is True
    assert db.commits == 1


def test_invalid_code_increments_attempt_counter(monkeypatch):
    monkeypatch.setattr(config.settings, "SECRET_KEY", "a" * 48)
    user = SimpleNamespace(id="user-id", is_email_verified=False)
    challenge = SimpleNamespace(
        code_hash=email_verification._code_hash("user-id", "123456"),
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=5),
        attempts=0,
    )
    db = FakeDB(challenge)

    assert email_verification.verify_email_code(db, user, "000000") is False
    assert challenge.attempts == 1
    assert user.is_email_verified is False
    assert db.deleted is False


def test_expired_code_is_rejected(monkeypatch):
    monkeypatch.setattr(config.settings, "SECRET_KEY", "a" * 48)
    user = SimpleNamespace(id="user-id", is_email_verified=False)
    challenge = SimpleNamespace(
        code_hash=email_verification._code_hash("user-id", "123456"),
        expires_at=datetime.now(timezone.utc) - timedelta(seconds=1),
        attempts=0,
    )
    db = FakeDB(challenge)

    assert email_verification.verify_email_code(db, user, "123456") is False
    assert challenge.attempts == 0
    assert db.commits == 0
