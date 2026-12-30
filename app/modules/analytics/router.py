from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends
from sqlalchemy import and_, func, select
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import FollowUp, InstituteMembership, Lead
from app.modules.institutes.dependencies import get_current_membership
from app.modules.analytics.schemas import DashboardSummary

router = APIRouter()

@router.get("/summary", response_model=DashboardSummary)
def dashboard_summary(membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    institute_id = membership.institute_id
    # Aggregate all lead metrics in one database round trip instead of six
    # separate COUNT queries. This is especially important on serverless DBs.
    lead_counts = db.execute(
        select(
            func.count(Lead.id),
            func.count(Lead.id).filter(Lead.status == "new"),
            func.count(Lead.id).filter(Lead.status == "registered"),
            func.count(Lead.id).filter(Lead.status == "lost"),
        ).where(Lead.institute_id == institute_id)
    ).one()
    total, new, registered, lost = (int(value or 0) for value in lead_counts)
    active = total - registered - lost

    now = datetime.now(timezone.utc)
    followup_counts = db.execute(
        select(
            func.count(FollowUp.id).filter(
                FollowUp.is_completed.is_(False), FollowUp.due_at < now
            ),
            func.count(FollowUp.id).filter(
                FollowUp.is_completed.is_(False),
                FollowUp.due_at >= now,
                FollowUp.due_at <= now + timedelta(days=7),
            ),
        ).where(FollowUp.institute_id == institute_id)
    ).one()
    overdue, upcoming = (int(value or 0) for value in followup_counts)
    conversion = round((registered / total) * 100, 2) if total else 0.0
    return DashboardSummary(
        total_leads=total,
        new_leads=new,
        active_leads=active,
        registered_leads=registered,
        lost_leads=lost,
        overdue_followups=overdue,
        upcoming_followups=upcoming,
        conversion_rate=conversion,
    )

@router.get("/lead-sources")
def lead_sources(membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    rows = db.execute(select(Lead.source, func.count(Lead.id)).where(Lead.institute_id == membership.institute_id).group_by(Lead.source).order_by(func.count(Lead.id).desc())).all()
    return [{"source": source or "unknown", "count": count} for source, count in rows]

@router.get("/course-demand")
def course_demand(membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    from app.models import Course
    rows = db.execute(select(Course.name, func.count(Lead.id)).join(Lead, and_(Lead.course_id == Course.id, Lead.institute_id == membership.institute_id), isouter=True).where(Course.institute_id == membership.institute_id).group_by(Course.id, Course.name).order_by(func.count(Lead.id).desc())).all()
    return [{"course": name, "inquiries": count} for name, count in rows]
