"""Project-wide request logging middleware."""

import logging
import time
from uuid import uuid4

from .logging import request_id


logger = logging.getLogger("config.requests")


class RequestLoggingMiddleware:
    """Log one safe, structured summary for each HTTP request."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        current_request_id = request.headers.get("X-Request-ID") or uuid4().hex
        token = request_id.set(current_request_id)
        request.request_id = current_request_id
        started_at = time.perf_counter()

        try:
            response = self.get_response(request)
        except Exception:
            logger.exception("request_failed method=%s path=%s", request.method, request.path)
            request_id.reset(token)
            raise

        response["X-Request-ID"] = current_request_id
        elapsed_ms = (time.perf_counter() - started_at) * 1000
        log_method = logger.warning if response.status_code >= 500 else logger.info
        log_method(
            "request_completed method=%s path=%s status=%s duration_ms=%.1f",
            request.method,
            request.path,
            response.status_code,
            elapsed_ms,
        )
        request_id.reset(token)
        return response
