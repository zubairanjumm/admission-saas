from fastapi import APIRouter

from app.modules.auth.router import router as auth_router
from app.modules.institutes.router import router as institutes_router

api_router = APIRouter()

api_router.include_router(
    auth_router,
    prefix="/auth",
    tags=["Authentication"],
)

api_router.include_router(
    institutes_router,
    prefix="/institutes",
    tags=["Institute Workspaces"],
)
