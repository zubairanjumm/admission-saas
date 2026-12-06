
import re
import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
)
from app.db.session import get_db
from app.models import User, Institute, InstituteMembership
from app.modules.auth.schemas import (
    RegisterRequest,
    LoginRequest,
    TokenResponse,
    UserResponse,
)
from app.modules.auth.dependencies import get_current_user

router = APIRouter()


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    data: RegisterRequest,
    db: Session = Depends(get_db),
):
    email = str(data.email).lower()

    existing_user = db.scalar(
        select(User).where(User.email == email)
    )

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email already registered",
        )

    slug_base = re.sub(
        r"[^a-z0-9]+",
        "-",
        data.institute_name.lower(),
    ).strip("-") or "institute"

    institute_slug = f"{slug_base}-{secrets.token_hex(3)}"

    try:
        user = User(
            full_name=data.full_name,
            email=email,
            password_hash=hash_password(data.password),
        )

        institute = Institute(
            name=data.institute_name,
            slug=institute_slug,
        )

        db.add_all([user, institute])
        db.flush()

        membership = InstituteMembership(
            user_id=user.id,
            institute_id=institute.id,
            role="owner",
        )

        db.add(membership)
        db.commit()

        return TokenResponse(
            access_token=create_access_token(str(user.id))
        )

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Could not create account. Please try again.",
        )

    except Exception:
        db.rollback()
        raise


@router.post("/login", response_model=TokenResponse)
def login(
    data: LoginRequest,
    db: Session = Depends(get_db),
):
    email = str(data.email).lower()

    user = db.scalar(
        select(User).where(User.email == email)
    )

    if (
        not user
        or not user.is_active
        or not verify_password(data.password, user.password_hash)
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
        )

    return TokenResponse(
        access_token=create_access_token(str(user.id))
    )


@router.get("/me", response_model=UserResponse)
def get_me(
    current_user: User = Depends(get_current_user),
):
    return current_user
