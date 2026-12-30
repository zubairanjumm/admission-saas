from datetime import datetime, timezone
from uuid import UUID
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import FollowUp, InstituteMembership, Lead, Notification, User
from app.modules.institutes.dependencies import get_current_membership
from app.modules.followups.schemas import FollowUpCreate, FollowUpUpdate, FollowUpResponse
from app.services.email import send_transactional_email

router = APIRouter()

def _ensure_member(db, institute_id, user_id):
    member = db.scalar(select(User.id).join(InstituteMembership, InstituteMembership.user_id == User.id).where(User.id == user_id, InstituteMembership.institute_id == institute_id))
    if member is None:
        raise HTTPException(404, "Assigned user is not a member of this workspace")

@router.get("", response_model=list[FollowUpResponse])
def list_followups(completed: bool | None = None, overdue_only: bool = False, limit: int = Query(50, ge=1, le=100), offset: int = Query(0, ge=0), membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    query = select(FollowUp).where(FollowUp.institute_id == membership.institute_id)
    if completed is not None:
        query = query.where(FollowUp.is_completed.is_(completed))
    if overdue_only:
        query = query.where(FollowUp.is_completed.is_(False), FollowUp.due_at < datetime.now(timezone.utc))
    return db.scalars(query.order_by(FollowUp.due_at).limit(limit).offset(offset)).all()

@router.post("", response_model=FollowUpResponse, status_code=status.HTTP_201_CREATED)
def create_followup(data: FollowUpCreate, background_tasks: BackgroundTasks, membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    lead = db.scalar(select(Lead).where(Lead.id == data.lead_id, Lead.institute_id == membership.institute_id))
    if lead is None:
        raise HTTPException(404, "Lead not found in this workspace")
    _ensure_member(db, membership.institute_id, data.assigned_to_id)
    followup = FollowUp(institute_id=membership.institute_id, **data.model_dump())
    db.add(followup)
    db.add(Notification(
        institute_id=membership.institute_id,
        user_id=data.assigned_to_id,
        title="New follow-up assigned",
        body=f"{data.title} — due {data.due_at.isoformat()}",
    ))
    assigned_user = db.get(User, data.assigned_to_id)
    if assigned_user:
        background_tasks.add_task(
            send_transactional_email,
            assigned_user.email,
            "A follow-up was assigned to you",
            f"{data.title} is due at {data.due_at.isoformat()}.",
        )
    db.commit()
    db.refresh(followup)
    return followup

@router.patch("/{followup_id}", response_model=FollowUpResponse)
def update_followup(followup_id: UUID, data: FollowUpUpdate, background_tasks: BackgroundTasks, membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    followup = db.scalar(select(FollowUp).where(FollowUp.id == followup_id, FollowUp.institute_id == membership.institute_id))
    if followup is None:
        raise HTTPException(404, "Follow-up not found")
    values = data.model_dump(exclude_unset=True)
    if "assigned_to_id" in values:
        if values["assigned_to_id"] is None:
            raise HTTPException(422, "assigned_to_id cannot be null")
        _ensure_member(db, membership.institute_id, values["assigned_to_id"])
    if "title" in values and values["title"] is None:
        raise HTTPException(422, "title cannot be null")
    if "due_at" in values and values["due_at"] is None:
        raise HTTPException(422, "due_at cannot be null")
    if "is_completed" in values and values["is_completed"] is None:
        raise HTTPException(422, "is_completed cannot be null")
    previous_assignee = followup.assigned_to_id
    reminder_schedule_changed = (
        "due_at" in values
        or "assigned_to_id" in values
        or values.get("is_completed") is False
    )
    for key, value in values.items():
        setattr(followup, key, value)
    if reminder_schedule_changed:
        followup.due_reminder_sent_at = None
        followup.overdue_reminder_sent_at = None
    if values.get("is_completed") is True:
        followup.completed_at = datetime.now(timezone.utc)
    elif values.get("is_completed") is False:
        followup.completed_at = None
    if followup.assigned_to_id != previous_assignee:
        db.add(Notification(
            institute_id=membership.institute_id,
            user_id=followup.assigned_to_id,
            title="Follow-up reassigned",
            body=f"{followup.title} has been assigned to you.",
        ))
        assigned_user = db.get(User, followup.assigned_to_id)
        if assigned_user:
            background_tasks.add_task(
                send_transactional_email,
                assigned_user.email,
                "A follow-up was reassigned to you",
                f"{followup.title} has been assigned to you.",
            )
    db.commit()
    db.refresh(followup)
    return followup
