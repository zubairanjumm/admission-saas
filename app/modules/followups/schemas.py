from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, field_validator
class FollowUpCreate(BaseModel):
    lead_id: UUID
    assigned_to_id: UUID
    title: str = Field(min_length=2, max_length=180)
    description: str | None = None
    due_at: datetime
class FollowUpUpdate(BaseModel):
    assigned_to_id: UUID | None = None
    title: str | None = Field(default=None, min_length=2, max_length=180)
    description: str | None = None
    due_at: datetime | None = None
    is_completed: bool | None = None
class FollowUpResponse(BaseModel):
    id: UUID
    institute_id: UUID
    lead_id: UUID
    assigned_to_id: UUID
    title: str
    description: str | None
    due_at: datetime
    is_completed: bool
    completed_at: datetime | None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)
