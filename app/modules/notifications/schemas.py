from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict
class NotificationResponse(BaseModel):
    id: UUID
    institute_id: UUID
    user_id: UUID
    title: str
    body: str
    is_read: bool
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)
