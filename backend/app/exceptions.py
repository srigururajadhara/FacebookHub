"""Domain exceptions. Mapped to HTTP responses in main.py."""


class AppError(Exception):
    """Base application error."""

    status_code: int = 500
    code: str = "internal_error"
    default_message: str = "Internal server error"

    def __init__(self, message: str | None = None) -> None:
        self.message = message or self.default_message
        super().__init__(self.message)


class NotFoundError(AppError):
    status_code = 404
    code = "not_found"
    default_message = "Resource not found"


class ConflictError(AppError):
    status_code = 409
    code = "conflict"
    default_message = "Resource already exists"


class ForbiddenError(AppError):
    status_code = 403
    code = "forbidden"
    default_message = "You do not have access to this resource"


class UnauthorizedError(AppError):
    status_code = 401
    code = "unauthorized"
    default_message = "Could not validate credentials"


class BadRequestError(AppError):
    status_code = 400
    code = "bad_request"
    default_message = "Bad request"


class ValidationFailedError(AppError):
    status_code = 422
    code = "validation_error"
    default_message = "Validation failed"


class ExternalServiceError(AppError):
    status_code = 502
    code = "external_service_error"
    default_message = "External service failed"
