from typing import Callable
from uuid import UUID

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import InstituteMembership
from app.modules.auth.dependencies import get_current_user
from app.models import User


def get_current_membership(
    institute_id: UUID = Header(alias="X-Institute-ID"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InstituteMembership:
    membership = db.scalar(
        select(InstituteMembership).where(
            InstituteMembership.institute_id == institute_id,
            InstituteMembership.user_id == current_user.id,
        )
    )

    if membership is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Institute workspace not found",
        )

    return membership


def require_roles(*allowed_roles: str) -> Callable:
    def role_dependency(
        membership: InstituteMembership = Depends(get_current_membership),
    ) -> InstituteMembership:
        if membership.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action",
            )
        return membership

    return role_dependency
