import json
import logging
from collections import deque
from threading import Lock
from time import monotonic
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from fastapi import HTTPException, Request as FastAPIRequest, status

from app.core.config import settings

logger = logging.getLogger(__name__)

_attempts: dict[tuple[str, str], deque[float]] = {}
_lock = Lock()

_UPSTASH_SCRIPT = """
local count = redis.call('INCR', KEYS[1])
if count == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[1])
end
local ttl = redis.call('TTL', KEYS[1])
return {count, ttl}
"""


def _enforce_shared_rate_limit(
    action: str,
    client_ip: str,
    *,
    limit: int,
    window_seconds: int,
) -> None:
    url = f"{settings.UPSTASH_REDIS_REST_URL.rstrip('/')}/pipeline"
    key = f"classpath:rate-limit:{action}:{client_ip}"
    payload = json.dumps(
        [["EVAL", _UPSTASH_SCRIPT, "1", key, str(window_seconds)]]
    ).encode("utf-8")
    request = Request(
        url,
        data=payload,
        headers={
            "Authorization": f"Bearer {settings.UPSTASH_REDIS_REST_TOKEN}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urlopen(request, timeout=5) as response:
            result = json.loads(response.read().decode("utf-8"))
        count, ttl = result[0]["result"]
        count = int(count)
        ttl = int(ttl)
    except (
        HTTPError,
        URLError,
        TimeoutError,
        OSError,
        ValueError,
        KeyError,
        TypeError,
        IndexError,
    ) as error:
        logger.error(
            "Shared rate-limit service request failed (%s)",
            type(error).__name__,
        )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Request protection is temporarily unavailable",
        ) from error

    if count > limit:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Please try again later.",
            headers={"Retry-After": str(max(1, ttl))},
        )


def enforce_rate_limit(
    request: FastAPIRequest,
    action: str,
    *,
    limit: int,
    window_seconds: int,
) -> None:
    client_ip = request.client.host if request.client else "unknown"

    if settings.UPSTASH_REDIS_REST_URL and settings.UPSTASH_REDIS_REST_TOKEN:
        _enforce_shared_rate_limit(
            action,
            client_ip,
            limit=limit,
            window_seconds=window_seconds,
        )
        return

    # Local fallback for development. Configure Upstash in hosted environments
    # so limits are shared across serverless instances.
    key = (action, client_ip)
    now = monotonic()
    cutoff = now - window_seconds

    with _lock:
        history = _attempts.setdefault(key, deque())
        while history and history[0] <= cutoff:
            history.popleft()

        if len(history) >= limit:
            retry_after = max(1, int(window_seconds - (now - history[0])))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please try again later.",
                headers={"Retry-After": str(retry_after)},
            )

        history.append(now)

        # Bound memory usage if a large number of distinct client IPs appear.
        if len(_attempts) > 10_000:
            for stale_key, timestamps in list(_attempts.items()):
                while timestamps and timestamps[0] <= cutoff:
                    timestamps.popleft()
                if not timestamps:
                    _attempts.pop(stale_key, None)


def reset_rate_limit_state() -> None:
    """Reset in-memory counters; intended for isolated tests only."""
    with _lock:
        _attempts.clear()
