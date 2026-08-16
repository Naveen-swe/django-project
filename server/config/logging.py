"""Logging helpers shared by the Django project."""

import logging
import re
from contextvars import ContextVar


request_id: ContextVar[str] = ContextVar("request_id", default="-")


class RequestIdFilter(logging.Filter):
    """Attach the current request identifier to every log record."""

    def filter(self, record: logging.LogRecord) -> bool:
        record.request_id = request_id.get()
        return True


class SensitiveDataFilter(logging.Filter):
    """Prevent common credentials and OTP values from reaching log output."""

    _patterns = (
        re.compile(r'("?(?:password|otp|access_?token|authorization)"?\s*[:=]\s*)[^,}\s]+', re.IGNORECASE),
    )

    def filter(self, record: logging.LogRecord) -> bool:
        message = record.getMessage()
        for pattern in self._patterns:
            message = pattern.sub(r"\1[REDACTED]", message)
        record.msg = message
        record.args = ()
        return True
