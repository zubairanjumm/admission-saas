import json
import logging
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from app.core.config import settings

logger = logging.getLogger(__name__)


def send_transactional_email(
    to_email: str,
    subject: str,
    text: str,
) -> bool:
    if not settings.RESEND_API_KEY or not settings.EMAIL_FROM:
        logger.info("Skipping email notification: Resend is not configured")
        return False

    payload = json.dumps(
        {
            "from": settings.EMAIL_FROM,
            "to": [to_email],
            "subject": subject,
            "text": text,
        }
    ).encode("utf-8")
    request = Request(
        "https://api.resend.com/emails",
        data=payload,
        headers={
            "Authorization": f"Bearer {settings.RESEND_API_KEY}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urlopen(request, timeout=10) as response:
            if 200 <= response.status < 300:
                return True
            logger.warning(
                "Resend rejected an email notification with HTTP %s",
                response.status,
            )
    except HTTPError as error:
        logger.warning(
            "Resend rejected an email notification with HTTP %s",
            error.code,
        )
    except URLError as error:
        logger.warning(
            "Resend could not be reached: %s",
            error.reason,
        )
    return False
