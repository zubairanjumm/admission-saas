import pytest
from fastapi import HTTPException
from starlette.requests import Request

from urllib.error import URLError

from app.core import rate_limit
from app.core.config import settings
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



class FakeRedisResponse:
    def __init__(self, payload):
        self.payload = payload

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, traceback):
        return False

    def read(self):
        return self.payload


def test_upstash_rate_limit_uses_shared_counter(monkeypatch):
    monkeypatch.setattr(
        settings, "UPSTASH_REDIS_REST_URL", "https://redis.example"
    )
    monkeypatch.setattr(settings, "UPSTASH_REDIS_REST_TOKEN", "test-token")
    monkeypatch.setattr(
        rate_limit,
        "urlopen",
        lambda request, timeout: FakeRedisResponse(b'[{"result":[3,42]}]'),
    )

    with pytest.raises(HTTPException) as error:
        enforce_rate_limit(
            make_request("192.0.2.20"),
            "login",
            limit=2,
            window_seconds=60,
        )

    assert error.value.status_code == 429
    assert error.value.headers["Retry-After"] == "42"


def test_upstash_failure_blocks_request_safely(monkeypatch):
    monkeypatch.setattr(
        settings, "UPSTASH_REDIS_REST_URL", "https://redis.example"
    )
    monkeypatch.setattr(settings, "UPSTASH_REDIS_REST_TOKEN", "test-token")

    def fail_request(request, timeout):
        raise URLError("service unavailable")

    monkeypatch.setattr(rate_limit, "urlopen", fail_request)

    with pytest.raises(HTTPException) as error:
        enforce_rate_limit(
            make_request("192.0.2.21"),
            "login",
            limit=2,
            window_seconds=60,
        )

    assert error.value.status_code == 503
