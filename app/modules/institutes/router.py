from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Institute, InstituteMembership, User
from app.modules.auth.dependencies import get_current_user
from app.modules.institutes.dependencies import (
    get_current_membership,
    require_roles,
)
from app.modules.institutes.schemas import (
    InstituteDetailResponse,
    InstituteUpdateRequest,
    InstituteWorkspaceResponse,
    InstituteMemberResponse,
)

router = APIRouter()


@router.get("", response_model=list[InstituteWorkspaceResponse])
def list_my_institutes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.execute(
        select(Institute, InstituteMembership.role)
        .join(
            InstituteMembership,
            InstituteMembership.institute_id == Institute.id,
        )
        .where(InstituteMembership.user_id == current_user.id)
        .order_by(Institute.name)
    ).all()

    return [
        InstituteWorkspaceResponse(
            institute_id=institute.id,
            name=institute.name,
            slug=institute.slug,
            role=role,
        )
        for institute, role in rows
    ]


@router.get("/current", response_model=InstituteDetailResponse)
def get_current_institute(
    membership: InstituteMembership = Depends(get_current_membership),
    db: Session = Depends(get_db),
):
    institute = db.get(Institute, membership.institute_id)
    if institute is None:
        raise HTTPException(status_code=404, detail="Institute not found")

    return InstituteDetailResponse(
        institute_id=institute.id,
        name=institute.name,
        slug=institute.slug,
        role=membership.role,
        created_at=institute.created_at,
    )


@router.patch(
    "/current",
    response_model=InstituteDetailResponse,
)
def update_current_institute(
    data: InstituteUpdateRequest,
    membership: InstituteMembership = Depends(
        require_roles("owner", "admin")
    ),
    db: Session = Depends(get_db),
):
    institute = db.get(Institute, membership.institute_id)
    if institute is None:
        raise HTTPException(status_code=404, detail="Institute not found")

    institute.name = data.name.strip()
    if len(institute.name) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Institute name must contain at least 2 characters",
        )

    db.commit()
    db.refresh(institute)

    return InstituteDetailResponse(
        institute_id=institute.id,
        name=institute.name,
        slug=institute.slug,
        role=membership.role,
        created_at=institute.created_at,
    )


@router.get(
    "/current/members",
    response_model=list[InstituteMemberResponse],
)
def list_current_institute_members(
    membership: InstituteMembership = Depends(get_current_membership),
    db: Session = Depends(get_db),
):
    rows = db.execute(
        select(
            User.id,
            User.full_name,
            User.email,
            InstituteMembership.role,
            InstituteMembership.created_at,
        )
        .join(
            InstituteMembership,
            InstituteMembership.user_id == User.id,
        )
        .where(
            InstituteMembership.institute_id == membership.institute_id
        )
        .order_by(User.full_name)
    ).all()

    return [
        InstituteMemberResponse(
            user_id=user_id,
            full_name=full_name,
            email=email,
            role=role,
            joined_at=created_at,
        )
        for user_id, full_name, email, role, created_at in rows
    ]
