import re
import secrets

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.rate_limit import enforce_rate_limit
from app.core.security import (
    clear_auth_cookies,
    create_access_token,
    hash_password,
    set_auth_cookies,
    verify_password,
)
from app.db.session import get_db
from app.models import Institute, InstituteMembership, User
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.schemas import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    UserResponse,
)

router = APIRouter()


def _start_session(response: Response, user_id: str) -> None:
    set_auth_cookies(response, create_access_token(user_id))


@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    data: RegisterRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    enforce_rate_limit(request, "register", limit=5, window_seconds=3600)
    email = str(data.email).lower()
    existing_user = db.scalar(select(User).where(User.email == email))
    if existing_user:
        raise HTTPException(status_code=409, detail="Email already registered")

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
        institute = Institute(name=data.institute_name, slug=institute_slug)
        db.add_all([user, institute])
        db.flush()
        db.add(
            InstituteMembership(
                user_id=user.id,
                institute_id=institute.id,
                role="owner",
            )
        )
        db.commit()
        _start_session(response, str(user.id))
        return AuthResponse()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Could not create account. Please try again.",
        )


@router.post("/login", response_model=AuthResponse)
def login(
    data: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    enforce_rate_limit(request, "login", limit=10, window_seconds=900)
    email = str(data.email).lower()
    user = db.scalar(select(User).where(User.email == email))
    if (
        not user
        or not user.is_active
        or not verify_password(data.password, user.password_hash)
    ):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    _start_session(response, str(user.id))
    return AuthResponse()


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout():
    response = Response(status_code=status.HTTP_204_NO_CONTENT)
    clear_auth_cookies(response)
    return response


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
