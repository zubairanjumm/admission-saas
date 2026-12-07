import pytest
from fastapi import HTTPException
from starlette.requests import Request

from app.core.rate_limit import enforce_rate_limit, reset_rate_limit_state


def make_request(ip: str) -> Request:
    return Request(
        {
            "type": "http",
            "method": "POST",
            "path": "/",
            "headers": [],
            "client": (ip, 12345),
            "server": ("testserver", 443),
            "scheme": "https",
        }
    )


def test_rate_limit_blocks_after_configured_attempts():
    reset_rate_limit_state()
    request = make_request("192.0.2.10")

    for _ in range(2):
        enforce_rate_limit(request, "login", limit=2, window_seconds=60)

    with pytest.raises(HTTPException) as error:
        enforce_rate_limit(request, "login", limit=2, window_seconds=60)

    assert error.value.status_code == 429
    assert error.value.headers["Retry-After"]


def test_rate_limit_is_scoped_by_action_and_client():
    reset_rate_limit_state()
    first = make_request("192.0.2.11")
    second = make_request("192.0.2.12")

    enforce_rate_limit(first, "login", limit=1, window_seconds=60)
    enforce_rate_limit(second, "login", limit=1, window_seconds=60)
    enforce_rate_limit(first, "register", limit=1, window_seconds=60)
