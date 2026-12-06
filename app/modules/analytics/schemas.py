from pydantic import BaseModel
class DashboardSummary(BaseModel):
    total_leads: int
    new_leads: int
    active_leads: int
    registered_leads: int
    lost_leads: int
    overdue_followups: int
    upcoming_followups: int
    conversion_rate: float
