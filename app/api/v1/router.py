from fastapi import APIRouter
from app.modules.auth.router import router as auth_router
from app.modules.institutes.router import router as institutes_router
from app.modules.courses.router import router as courses_router
from app.modules.leads.router import router as leads_router
from app.modules.followups.router import router as followups_router
from app.modules.notifications.router import router as notifications_router
from app.modules.analytics.router import router as analytics_router

api_router = APIRouter()
api_router.include_router(auth_router, prefix="/auth", tags=["Authentication"])
api_router.include_router(institutes_router, prefix="/institutes", tags=["Institute Workspaces"])
api_router.include_router(courses_router, prefix="/courses", tags=["Courses"])
api_router.include_router(leads_router, prefix="/leads", tags=["Admission Leads"])
api_router.include_router(followups_router, prefix="/followups", tags=["Follow-ups"])
api_router.include_router(notifications_router, prefix="/notifications", tags=["Notifications"])
api_router.include_router(analytics_router, prefix="/analytics", tags=["Analytics"])
