from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


InstituteRole = Literal["owner", "admin", "staff"]


class InstituteWorkspaceResponse(BaseModel):
    institute_id: UUID
    name: str
    slug: str
    role: InstituteRole


class InstituteDetailResponse(InstituteWorkspaceResponse):
    created_at: datetime


class InstituteUpdateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=150)

class InstituteMemberResponse(BaseModel):
    user_id: UUID
    full_name: str
    email: str
    role: InstituteRole
    joined_at: datetime
