from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, EmailStr, Field
LEAD_STATUSES = ("new", "contacted", "interested", "follow_up", "registered", "lost")
class LeadCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=40)
    course_id: UUID | None = None
    assigned_to_id: UUID | None = None
    source: str | None = Field(default=None, max_length=80)
    status: str = "new"
    notes: str | None = None
class LeadUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=40)
    course_id: UUID | None = None
    assigned_to_id: UUID | None = None
    source: str | None = Field(default=None, max_length=80)
    status: str | None = None
    notes: str | None = None
    lost_reason: str | None = Field(default=None, max_length=250)
class LeadResponse(BaseModel):
    id: UUID
    institute_id: UUID
    course_id: UUID | None
    assigned_to_id: UUID | None
    full_name: str
    email: str | None
    phone: str | None
    source: str | None
    status: str
    notes: str | None
    lost_reason: str | None
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)
