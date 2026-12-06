from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models import Course, InstituteMembership
from app.modules.institutes.dependencies import get_current_membership, require_roles
from app.modules.courses.schemas import CourseCreate, CourseUpdate, CourseResponse

router = APIRouter()

@router.get("", response_model=list[CourseResponse])
def list_courses(active_only: bool = False, limit: int = Query(50, ge=1, le=100), offset: int = Query(0, ge=0), membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    query = select(Course).where(Course.institute_id == membership.institute_id)
    if active_only:
        query = query.where(Course.is_active.is_(True))
    return db.scalars(query.order_by(Course.name).limit(limit).offset(offset)).all()

@router.post("", response_model=CourseResponse, status_code=status.HTTP_201_CREATED)
def create_course(data: CourseCreate, membership: InstituteMembership = Depends(require_roles("owner", "admin")), db: Session = Depends(get_db)):
    course = Course(institute_id=membership.institute_id, **data.model_dump())
    db.add(course)
    db.commit()
    db.refresh(course)
    return course

@router.get("/{course_id}", response_model=CourseResponse)
def get_course(course_id: UUID, membership: InstituteMembership = Depends(get_current_membership), db: Session = Depends(get_db)):
    course = db.scalar(select(Course).where(Course.id == course_id, Course.institute_id == membership.institute_id))
    if course is None:
        raise HTTPException(404, "Course not found")
    return course

@router.patch("/{course_id}", response_model=CourseResponse)
def update_course(course_id: UUID, data: CourseUpdate, membership: InstituteMembership = Depends(require_roles("owner", "admin")), db: Session = Depends(get_db)):
    course = db.scalar(select(Course).where(Course.id == course_id, Course.institute_id == membership.institute_id))
    if course is None:
        raise HTTPException(404, "Course not found")
    values = data.model_dump(exclude_unset=True)
    for required_field in ("name", "fee_currency", "is_active"):
        if required_field in values and values[required_field] is None:
            raise HTTPException(422, f"{required_field} cannot be null")
    for key, value in values.items():
        setattr(course, key, value)
    db.commit()
    db.refresh(course)
    return course

@router.delete("/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_course(course_id: UUID, membership: InstituteMembership = Depends(require_roles("owner", "admin")), db: Session = Depends(get_db)):
    course = db.scalar(select(Course).where(Course.id == course_id, Course.institute_id == membership.institute_id))
    if course is None:
        raise HTTPException(404, "Course not found")
    course.is_active = False
    db.commit()
