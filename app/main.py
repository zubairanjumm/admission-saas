import secrets

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.v1.router import api_router
from app.core.config import settings
from app.db.session import get_db
from app.services.followup_reminders import send_scheduled_followup_reminders

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    debug=settings.DEBUG,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=[
        "Authorization",
        "Content-Type",
        "X-Institute-ID",
        "X-CSRF-Token",
    ],
)


def _apply_security_headers(response, request: Request):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-Permitted-Cross-Domain-Policies"] = "none"
    response.headers["Cross-Origin-Resource-Policy"] = "same-origin"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = (
        "camera=(), microphone=(), geolocation=()"
    )
    response.headers["Cross-Origin-Opener-Policy"] = "same-origin"
    response.headers["Cache-Control"] = "no-store"
    if request.url.scheme == "https":
        response.headers["Strict-Transport-Security"] = (
            "max-age=31536000; includeSubDomains"
        )
    return response


@app.middleware("http")
async def security_middleware(request: Request, call_next):
    origin = request.headers.get("origin")
    if (
        origin
        and request.method not in {"GET", "HEAD", "OPTIONS"}
        and origin not in settings.CORS_ORIGINS
    ):
        response = JSONResponse(
            status_code=403,
            content={"detail": "Request origin is not allowed"},
        )
        return _apply_security_headers(response, request)

    response = await call_next(request)
    return _apply_security_headers(response, request)


app.include_router(api_router, prefix="/api/v1")


@app.get("/", tags=["Health"])
async def root():
    return {"message": "API is running"}


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok"}


@app.get("/health/ready", tags=["Health"])
def readiness_check(db: Session = Depends(get_db)):
    """Report ready only when the application can reach its database."""
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError:
        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        )
    return {"status": "ready", "database": "ok"}


@app.get("/cron/followup-reminders", tags=["Scheduled Jobs"])
def followup_reminder_cron(
    request: Request,
    db: Session = Depends(get_db),
):
    """Daily Vercel schedule: email due-soon and overdue follow-ups."""
    cron_secret = settings.CRON_SECRET
    authorization = request.headers.get("authorization", "")
    if not cron_secret or not secrets.compare_digest(
        authorization,
        f"Bearer {cron_secret}",
    ):
        raise HTTPException(status_code=401, detail="Unauthorized")

    if not settings.RESEND_API_KEY or not settings.EMAIL_FROM:
        raise HTTPException(
            status_code=503,
            detail="Transactional email is not configured",
        )

    result = send_scheduled_followup_reminders(db)
    if result["failed"]:
        raise HTTPException(
            status_code=502,
            detail="Some follow-up reminder emails could not be delivered",
        )
    return result
