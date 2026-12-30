from datetime import datetime, timedelta, timezone

from sqlalchemy import and_, or_, select, text
from sqlalchemy.orm import Session

from app.models import FollowUp, Lead, Notification, User
from app.services.email import send_transactional_email


ADVISORY_LOCK_KEY = 726194038


def send_scheduled_followup_reminders(
    db: Session,
    now: datetime | None = None,
) -> dict[str, int | bool]:
    """Send one due-soon and one overdue email per follow-up."""
    now = now or datetime.now(timezone.utc)
    due_window = now + timedelta(hours=24)

    # Prevent overlapping Vercel invocations from sending duplicate emails.
    if db.bind is not None and db.bind.dialect.name == "postgresql":
        locked = db.execute(
            text("SELECT pg_try_advisory_xact_lock(:lock_key)"),
            {"lock_key": ADVISORY_LOCK_KEY},
        ).scalar()
        if not locked:
            db.rollback()
            return {"skipped": True, "sent": 0, "failed": 0}

    candidates = db.execute(
        select(FollowUp, User, Lead)
        .join(User, User.id == FollowUp.assigned_to_id)
        .join(Lead, Lead.id == FollowUp.lead_id)
        .where(
            FollowUp.is_completed.is_(False),
            FollowUp.due_at <= due_window,
            or_(
                and_(
                    FollowUp.due_at > now,
                    FollowUp.due_reminder_sent_at.is_(None),
                ),
                and_(
                    FollowUp.due_at <= now,
                    FollowUp.overdue_reminder_sent_at.is_(None),
                ),
            ),
        )
        .order_by(FollowUp.due_at)
        .limit(500)
    ).all()

    sent = 0
    failed = 0
    for followup, assigned_user, lead in candidates:
        due_at = followup.due_at
        if due_at.tzinfo is None:
            due_at = due_at.replace(tzinfo=timezone.utc)

        is_overdue = due_at <= now
        if is_overdue:
            subject = f"Overdue follow-up: {followup.title}"
            title = "Follow-up is overdue"
            body = (
                f'{followup.title} for {lead.full_name} was due '
                f'{due_at.isoformat()} and is still incomplete.'
            )
            marker = "overdue_reminder_sent_at"
        else:
            subject = f"Follow-up due within 24 hours: {followup.title}"
            title = "Follow-up due within 24 hours"
            body = (
                f'{followup.title} for {lead.full_name} is due '
                f'{due_at.isoformat()}.'
            )
            marker = "due_reminder_sent_at"

        delivered = send_transactional_email(
            assigned_user.email,
            subject,
            body,
        )
        if not delivered:
            failed += 1
            continue

        setattr(followup, marker, now)
        db.add(
            Notification(
                institute_id=followup.institute_id,
                user_id=assigned_user.id,
                title=title,
                body=body,
            )
        )
        sent += 1

    db.commit()
    return {"skipped": False, "sent": sent, "failed": failed}
