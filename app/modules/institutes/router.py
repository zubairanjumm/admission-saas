from uuid import UUID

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
    InstituteMemberAddRequest,
    InstituteMemberRoleUpdate,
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


@router.post("/current/members", response_model=InstituteMemberResponse, status_code=status.HTTP_201_CREATED)
def add_institute_member(
    data: InstituteMemberAddRequest,
    membership: InstituteMembership = Depends(require_roles("owner", "admin")),
    db: Session = Depends(get_db),
):
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    if user is None or not user.is_active:
        raise HTTPException(404, "Active user account not found")
    if data.role == "admin" and membership.role != "owner":
        raise HTTPException(403, "Only the owner can appoint an admin")
    existing = db.scalar(select(InstituteMembership).where(
        InstituteMembership.user_id == user.id,
        InstituteMembership.institute_id == membership.institute_id,
    ))
    if existing:
        raise HTTPException(409, "User is already a member")
    new_membership = InstituteMembership(
        user_id=user.id,
        institute_id=membership.institute_id,
        role=data.role,
    )
    db.add(new_membership)
    db.commit()
    db.refresh(new_membership)
    return InstituteMemberResponse(
        user_id=user.id, full_name=user.full_name, email=user.email,
        role=new_membership.role, joined_at=new_membership.created_at,
    )


@router.patch("/current/members/{user_id}", response_model=InstituteMemberResponse)
def update_institute_member_role(
    user_id: UUID,
    data: InstituteMemberRoleUpdate,
    membership: InstituteMembership = Depends(require_roles("owner", "admin")),
    db: Session = Depends(get_db),
):
    target = db.scalar(select(InstituteMembership).where(
        InstituteMembership.user_id == user_id,
        InstituteMembership.institute_id == membership.institute_id,
    ))
    if target is None:
        raise HTTPException(404, "Member not found")
    if target.role == "owner":
        raise HTTPException(409, "The workspace owner role cannot be changed here")
    if target.role == "admin" and membership.role != "owner":
        raise HTTPException(403, "Only the owner can manage an admin")
    if data.role == "admin" and membership.role != "owner":
        raise HTTPException(403, "Only the owner can appoint an admin")
    target.role = data.role
    db.commit()
    user = db.get(User, user_id)
    db.refresh(target)
    return InstituteMemberResponse(
        user_id=user.id, full_name=user.full_name, email=user.email,
        role=target.role, joined_at=target.created_at,
    )


@router.delete("/current/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_institute_member(
    user_id: UUID,
    membership: InstituteMembership = Depends(require_roles("owner", "admin")),
    db: Session = Depends(get_db),
):
    target = db.scalar(select(InstituteMembership).where(
        InstituteMembership.user_id == user_id,
        InstituteMembership.institute_id == membership.institute_id,
    ))
    if target is None:
        raise HTTPException(404, "Member not found")
    if target.role == "owner":
        raise HTTPException(409, "The workspace owner cannot be removed")
    if target.role == "admin" and membership.role != "owner":
        raise HTTPException(403, "Only the owner can remove an admin")
    db.delete(target)
    db.commit()
