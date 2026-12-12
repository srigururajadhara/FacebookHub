"""JWT creation/verification and password hashing helpers."""

import hashlib
import logging
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any, Literal

import bcrypt
from jose import JWTError, jwt

from app.config import settings
from app.exceptions import UnauthorizedError

logger = logging.getLogger(__name__)

TokenType = Literal["access", "refresh"]


def hash_password(password: str) -> str:
    """Return a bcrypt hash of the password."""
    return bcrypt.hashpw(password.encode("utf-8")[:72], bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    """Check a password against a bcrypt hash."""
    try:
        return bcrypt.checkpw(password.encode("utf-8")[:72], hashed.encode("utf-8"))
    except ValueError:
        return False


def _encode(subject: int, token_type: TokenType, expires: timedelta) -> tuple[str, datetime]:
    now = datetime.now(UTC)
    exp = now + expires
    payload: dict[str, Any] = {
        "sub": str(subject),
        "type": token_type,
        "iat": now,
        "exp": exp,
        "jti": uuid.uuid4().hex,
    }
    token = jwt.encode(
        payload, settings.SECRET_KEY.get_secret_value(), algorithm=settings.ALGORITHM
    )
    return token, exp


def create_access_token(user_id: int) -> str:
    """Create a short-lived access token."""
    token, _ = _encode(user_id, "access", timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
    return token


def create_refresh_token(user_id: int) -> tuple[str, datetime]:
    """Create a refresh token; returns (token, expiry)."""
    return _encode(user_id, "refresh", timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS))


def decode_token(token: str, expected_type: TokenType) -> dict[str, Any]:
    """Decode and validate a token of the expected type.

    Raises:
        UnauthorizedError: If the token is invalid, expired or of the wrong type.
    """
    try:
        payload: dict[str, Any] = jwt.decode(
            token, settings.SECRET_KEY.get_secret_value(), algorithms=[settings.ALGORITHM]
        )
    except JWTError as exc:
        logger.info("JWT decode failed: %s", exc.__class__.__name__)
        raise UnauthorizedError("Invalid or expired token") from exc
    if payload.get("type") != expected_type or not str(payload.get("sub", "")).isdigit():
        raise UnauthorizedError("Invalid token")
    return payload


def hash_token(token: str) -> str:
    """SHA-256 hex digest used to store refresh tokens at rest."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
