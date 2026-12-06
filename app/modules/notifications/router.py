from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import InstituteMembership, Notification, User
from app.modules.auth.dependencies import get_current_user
from app.modules.institutes.dependencies import get_current_membership
from app.modules.notifications.schemas import NotificationResponse

router = APIRouter()

@router.get("", response_model=list[NotificationResponse])
def list_notifications(unread_only: bool = False, limit: int = Query(50, ge=1, le=100), membership: InstituteMembership = Depends(get_current_membership), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = select(Notification).where(Notification.institute_id == membership.institute_id, Notification.user_id == current_user.id)
    if unread_only:
        query = query.where(Notification.is_read.is_(False))
    return db.scalars(query.order_by(Notification.created_at.desc()).limit(limit)).all()

@router.patch("/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: UUID, membership: InstituteMembership = Depends(get_current_membership), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    item = db.scalar(select(Notification).where(Notification.id == notification_id, Notification.institute_id == membership.institute_id, Notification.user_id == current_user.id))
    if item is None:
        raise HTTPException(404, "Notification not found")
    item.is_read = True
    db.commit()
    db.refresh(item)
    return item
