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
    MessageResponse,
    RegisterRequest,
    ResendVerificationRequest,
    UserResponse,
    VerifyEmailRequest,
)
from app.services.email_verification import issue_email_verification, verify_email_code

router = APIRouter()


def _start_session(response: Response, user_id: str) -> None:
    set_auth_cookies(response, create_access_token(user_id))


@router.post(
    "/register",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    data: RegisterRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    enforce_rate_limit(request, "register", limit=5, window_seconds=3600)
    email = str(data.email).lower()
    existing_user = db.scalar(select(User).where(User.email == email))
    if existing_user:
        raise HTTPException(status_code=409, detail="Email already registered")

    slug_base = re.sub(r"[^a-z0-9]+", "-", data.institute_name.lower()).strip("-") or "institute"
    institute_slug = f"{slug_base}-{secrets.token_hex(3)}"

    try:
        user = User(
            full_name=data.full_name,
            email=email,
            password_hash=hash_password(data.password),
            is_email_verified=False,
        )
        institute = Institute(name=data.institute_name, slug=institute_slug)
        db.add_all([user, institute])
        db.flush()
        db.add(InstituteMembership(user_id=user.id, institute_id=institute.id, role="owner"))
        db.commit()
        db.refresh(user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Could not create account. Please try again.",
        )

    if not issue_email_verification(db, user):
        raise HTTPException(
            status_code=503,
            detail="Your account was created, but the verification email could not be sent. Use Resend code to try again.",
        )
    return MessageResponse(message="Verification code sent")


@router.post("/verify-email", response_model=AuthResponse)
def verify_email(
    data: VerifyEmailRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    enforce_rate_limit(request, "verify-email", limit=10, window_seconds=900)
    user = db.scalar(select(User).where(User.email == str(data.email).lower()))
    if not user or user.is_email_verified or not verify_email_code(db, user, data.code):
        raise HTTPException(status_code=400, detail="Invalid or expired verification code")
    _start_session(response, str(user.id))
    return AuthResponse()


@router.post("/resend-verification", response_model=MessageResponse)
def resend_verification(
    data: ResendVerificationRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    enforce_rate_limit(request, "resend-verification", limit=3, window_seconds=900)
    email = str(data.email).lower()
    user = db.scalar(select(User).where(User.email == email))
    if user and not user.is_email_verified:
        issue_email_verification(db, user)
    return MessageResponse(message="If the account needs verification, a code has been sent")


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
    if not user.is_email_verified:
        raise HTTPException(
            status_code=403,
            detail="Please verify your email before signing in. You can request a new code.",
        )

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
