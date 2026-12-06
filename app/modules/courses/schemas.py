from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict
class CourseCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    description: str | None = None
    duration: str | None = Field(default=None, max_length=100)
    fee_amount: float | None = Field(default=None, ge=0)
    fee_currency: str = Field(default="USD", min_length=3, max_length=3)
class CourseUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = None
    duration: str | None = Field(default=None, max_length=100)
    fee_amount: float | None = Field(default=None, ge=0)
    fee_currency: str | None = Field(default=None, min_length=3, max_length=3)
    is_active: bool | None = None
class CourseResponse(BaseModel):
    id: UUID
    institute_id: UUID
    name: str
    description: str | None
    duration: str | None
    fee_amount: float | None
    fee_currency: str
    is_active: bool
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)
