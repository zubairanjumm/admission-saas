import csv
import io
from uuid import UUID
from fastapi import APIRouter, BackgroundTasks, Body, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import Course, InstituteMembership, Lead, Notification, User
from app.modules.institutes.dependencies import get_current_membership
from app.modules.leads.schemas import LEAD_STATUSES, LeadCreate, LeadUpdate, LeadResponse
from app.services.email import send_transactional_email
from app.core.rate_limit import enforce_rate_limit

router = APIRouter()


def _safe_csv_cell(value: object) -> str:
    """Prevent spreadsheet formula execution when exporting untrusted lead data."""
    text = "" if value is None else str(value)
    first_non_whitespace = text.lstrip(" \\t\\r\\n")[:1]
    if first_non_whitespace in {"=", "+", "-", "@"}:
        return f"'{text}"
    return text


def _validate_related(db: Session, institute_id, course_id, assigned_to_id):
    if course_id and db.scalar(select(Course.id).where(Course.id == course_id, Course.institute_id == institute_id)) is None:
        raise HTTPException(404, "Course not found in this workspace")
    if assigned_to_id and db.scalar(select(User.id).join(InstituteMembership, InstituteMembership.user_id == User.id).where(User.id == assigned_to_id, InstituteMembership.institute_id == institute_id)) is None:
        raise HTTPException(404, "Assigned user is not a member of this workspace")

@router.get("", response_model=list[LeadResponse])
def list_leads(status_filter: str | None = Query(default=None, alias="status"), search: str | None = None, limit: int = Query(50, ge=1, le=100), offset: int = Query(0, ge=0), membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    query = select(Lead).where(Lead.institute_id == membership.institute_id)
    if status_filter:
        if status_filter not in LEAD_STATUSES:
            raise HTTPException(422, "Invalid lead status")
        query = query.where(Lead.status == status_filter)
    if search:
        term = f"%{search.strip()}%"
        query = query.where((Lead.full_name.ilike(term)) | (Lead.email.ilike(term)) | (Lead.phone.ilike(term)))
    return db.scalars(query.order_by(Lead.created_at.desc()).limit(limit).offset(offset)).all()

@router.post("", response_model=LeadResponse, status_code=status.HTTP_201_CREATED)
def create_lead(data: LeadCreate, background_tasks: BackgroundTasks, membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    if data.status not in LEAD_STATUSES:
        raise HTTPException(422, "Invalid lead status")
    _validate_related(db, membership.institute_id, data.course_id, data.assigned_to_id)
    values = data.model_dump()
    if values.get("email"):
        values["email"] = values["email"].lower()
    lead = Lead(institute_id=membership.institute_id, **values)
    db.add(lead)
    if lead.assigned_to_id:
        db.add(Notification(
            institute_id=membership.institute_id,
            user_id=lead.assigned_to_id,
            title="New admission lead assigned",
            body=f"New inquiry from {lead.full_name}.",
        ))
        assigned_user = db.get(User, lead.assigned_to_id)
        if assigned_user:
            background_tasks.add_task(
                send_transactional_email,
                assigned_user.email,
                "A new admission lead was assigned to you",
                f"A new inquiry from {lead.full_name} has been assigned to you.",
            )
    db.commit()
    db.refresh(lead)
    return lead

@router.get("/{lead_id}", response_model=LeadResponse)
def get_lead(lead_id: UUID, membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    lead = db.scalar(select(Lead).where(Lead.id == lead_id, Lead.institute_id == membership.institute_id))
    if lead is None:
        raise HTTPException(404, "Lead not found")
    return lead

@router.patch("/{lead_id}", response_model=LeadResponse)
def update_lead(lead_id: UUID, data: LeadUpdate, background_tasks: BackgroundTasks, membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    lead = db.scalar(select(Lead).where(Lead.id == lead_id, Lead.institute_id == membership.institute_id))
    if lead is None:
        raise HTTPException(404, "Lead not found")
    values = data.model_dump(exclude_unset=True)
    if "status" in values and values["status"] not in LEAD_STATUSES:
        raise HTTPException(422, "Invalid lead status")
    if "full_name" in values and values["full_name"] is None:
        raise HTTPException(422, "full_name cannot be null")
    _validate_related(db, membership.institute_id, values.get("course_id", lead.course_id), values.get("assigned_to_id", lead.assigned_to_id))
    if values.get("email"):
        values["email"] = values["email"].lower()
    previous_assignee = lead.assigned_to_id
    for key, value in values.items():
        setattr(lead, key, value)
    if lead.assigned_to_id and lead.assigned_to_id != previous_assignee:
        db.add(Notification(
            institute_id=membership.institute_id,
            user_id=lead.assigned_to_id,
            title="Admission lead assigned to you",
            body=f"You are now responsible for {lead.full_name}.",
        ))
        assigned_user = db.get(User, lead.assigned_to_id)
        if assigned_user:
            background_tasks.add_task(
                send_transactional_email,
                assigned_user.email,
                "An admission lead was assigned to you",
                f"You are now responsible for following up with {lead.full_name}.",
            )
    db.commit()
    db.refresh(lead)
    return lead

@router.delete("/{lead_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_lead(lead_id: UUID, membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    lead = db.scalar(select(Lead).where(Lead.id == lead_id, Lead.institute_id == membership.institute_id))
    if lead is None:
        raise HTTPException(404, "Lead not found")
    db.delete(lead)
    db.commit()

@router.get("/export/csv")
def export_leads_csv(membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    leads = db.scalars(select(Lead).where(Lead.institute_id == membership.institute_id).order_by(Lead.created_at.desc())).all()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["full_name", "email", "phone", "source", "status", "notes"])
    for lead in leads:
        writer.writerow(
            [
                _safe_csv_cell(lead.full_name),
                _safe_csv_cell(lead.email),
                _safe_csv_cell(lead.phone),
                _safe_csv_cell(lead.source),
                _safe_csv_cell(lead.status),
                _safe_csv_cell(lead.notes),
            ]
        )
    return Response(content=output.getvalue(), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=leads.csv"})

@router.post("/import/csv", status_code=status.HTTP_200_OK)
def import_leads_csv(request: Request, csv_text: str = Body(media_type="text/plain"), membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    enforce_rate_limit(request, "csv_import", limit=10, window_seconds=3600)
    if len(csv_text.encode("utf-8")) > 1_000_000:
        raise HTTPException(413, "CSV file exceeds the 1 MB import limit")
    reader = csv.DictReader(io.StringIO(csv_text))
    required = {"full_name"}
    if not reader.fieldnames or not required.issubset(set(reader.fieldnames)):
        raise HTTPException(422, "CSV must include a full_name column")
    created = 0
    for row in reader:
        name = (row.get("full_name") or "").strip()
        if len(name) < 2:
            continue
        lead_status = (row.get("status") or "new").strip().lower()
        if lead_status not in LEAD_STATUSES:
            lead_status = "new"
        db.add(Lead(institute_id=membership.institute_id, full_name=name, email=(row.get("email") or "").strip().lower() or None, phone=(row.get("phone") or "").strip() or None, source=(row.get("source") or "").strip() or None, status=lead_status, notes=(row.get("notes") or "").strip() or None))
        created += 1
    db.commit()
    return {"created": created}
