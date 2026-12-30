import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import EmailVerification, User
from app.services.email import send_transactional_email

CODE_TTL_MINUTES = 10
MAX_ATTEMPTS = 5
RESEND_COOLDOWN_SECONDS = 60


def _code_hash(user_id: str, code: str) -> str:
    message = f"email-verification:{user_id}:{code}".encode()
    return hmac.new(settings.SECRET_KEY.encode(), message, hashlib.sha256).hexdigest()


def issue_email_verification(db: Session, user: User) -> bool:
    if not settings.RESEND_API_KEY or not settings.EMAIL_FROM:
        return False

    now = datetime.now(timezone.utc)
    existing = db.scalar(
        select(EmailVerification).where(EmailVerification.user_id == user.id)
    )
    if existing and existing.created_at > now - timedelta(seconds=RESEND_COOLDOWN_SECONDS):
        return False

    db.execute(delete(EmailVerification).where(EmailVerification.user_id == user.id))
    code = f"{secrets.randbelow(1_000_000):06d}"
    challenge = EmailVerification(
        user_id=user.id,
        code_hash=_code_hash(str(user.id), code),
        expires_at=now + timedelta(minutes=CODE_TTL_MINUTES),
        attempts=0,
    )
    db.add(challenge)
    db.commit()

    sent = send_transactional_email(
        user.email,
        "Your Classpath verification code",
        (
            f"Hi {user.full_name},\n\n"
            f"Your Classpath verification code is: {code}\n\n"
            f"It expires in {CODE_TTL_MINUTES} minutes and can only be used once. "
            "If you did not create this account, you can ignore this email."
        ),
    )
    if not sent:
        db.delete(challenge)
        db.commit()
    return sent


def verify_email_code(db: Session, user: User, code: str) -> bool:
    challenge = db.scalar(
        select(EmailVerification)
        .where(EmailVerification.user_id == user.id)
        .with_for_update()
    )
    now = datetime.now(timezone.utc)
    if (
        challenge is None
        or challenge.expires_at <= now
        or challenge.attempts >= MAX_ATTEMPTS
    ):
        return False

    challenge.attempts += 1
    valid = hmac.compare_digest(
        challenge.code_hash,
        _code_hash(str(user.id), code),
    )
    if valid:
        user.is_email_verified = True
        db.delete(challenge)
    db.commit()
    return valid
