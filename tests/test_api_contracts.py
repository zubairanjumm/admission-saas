from app.main import app
from app.modules.leads.schemas import LEAD_STATUSES


def test_health_endpoint_is_registered():
    paths = {route.path for route in app.routes}
    assert "/" in paths
    assert "/health" in paths


def test_all_mvp_modules_are_registered():
    paths = {route.path for route in app.routes}
    expected = {
        "/api/v1/auth/register",
        "/api/v1/institutes",
        "/api/v1/courses",
        "/api/v1/leads",
        "/api/v1/followups",
        "/api/v1/notifications",
        "/api/v1/analytics/summary",
    }
    assert expected.issubset(paths)


def test_admission_pipeline_statuses_are_complete():
    assert LEAD_STATUSES == (
        "new",
        "contacted",
        "interested",
        "follow_up",
        "registered",
        "lost",
    )
