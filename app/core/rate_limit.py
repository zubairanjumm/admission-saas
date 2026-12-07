from collections import deque
from threading import Lock
from time import monotonic

from fastapi import HTTPException, Request, status

_attempts: dict[tuple[str, str], deque[float]] = {}
_lock = Lock()


def enforce_rate_limit(
    request: Request,
    action: str,
    *,
    limit: int,
    window_seconds: int,
) -> None:
    client_ip = request.client.host if request.client else "unknown"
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
