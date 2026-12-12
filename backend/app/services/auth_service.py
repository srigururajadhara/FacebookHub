"""Authentication business logic."""

import logging
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth.jwt import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.config import settings
from app.exceptions import ConflictError, UnauthorizedError
from app.models import RefreshToken, User
from app.schemas.auth import TokenResponse, UserCreate, UserUpdate

logger = logging.getLogger(__name__)

# Verified against when the user is unknown, to equalise timing.
_DUMMY_HASH = hash_password("dummy-password-1")


def get_user_by_email(db: Session, email: str) -> User | None:
    """Look up a user by (case-insensitive) email."""
    return db.scalar(select(User).where(User.email == email.lower()))


def issue_tokens(db: Session, user: User) -> TokenResponse:
    """Create an access/refresh pair and persist the refresh token (hashed)."""
    refresh, expires_at = create_refresh_token(user.id)
    db.add(RefreshToken(user_id=user.id, token=hash_token(refresh), expires_at=expires_at))
    db.commit()
    return TokenResponse(
        access_token=create_access_token(user.id),
        refresh_token=refresh,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


def register_user(db: Session, data: UserCreate) -> User:
    """Create a password-based user.

    Raises:
        ConflictError: If the email is already registered.
    """
    email = data.email.lower()
    if get_user_by_email(db, email):
        raise ConflictError("Email already registered")
    user = User(email=email, hashed_password=hash_password(data.password), full_name=data.full_name)
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError("Email already registered") from exc
    db.refresh(user)
    logger.info("User registered id=%s", user.id)
    return user


def authenticate_user(db: Session, email: str, password: str) -> User:
    """Verify credentials.

    Raises:
        UnauthorizedError: On bad credentials or inactive user.
    """
    user = get_user_by_email(db, email)
    if user is None or not user.hashed_password:
        verify_password(password, _DUMMY_HASH)
        raise UnauthorizedError("Incorrect email or password")
    if not verify_password(password, user.hashed_password) or not user.is_active:
        raise UnauthorizedError("Incorrect email or password")
    return user


def refresh_tokens(db: Session, refresh_token: str) -> TokenResponse:
    """Rotate a refresh token: revoke the old one and issue a new pair.

    Raises:
        UnauthorizedError: If the token is invalid, revoked, expired or the user is inactive.
    """
    payload = decode_token(refresh_token, "refresh")
    stored = db.scalar(select(RefreshToken).where(RefreshToken.token == hash_token(refresh_token)))
    if stored is not None and stored.expires_at.tzinfo is None:
        expires_at = stored.expires_at.replace(tzinfo=UTC)  # naive (e.g. SQLite) -> UTC
    else:
        expires_at = stored.expires_at if stored else datetime.now(UTC)
    if stored is None or stored.revoked or expires_at <= datetime.now(UTC):
        if stored is not None and stored.revoked:
            logger.warning("Reuse of revoked refresh token for user id=%s", stored.user_id)
        raise UnauthorizedError("Invalid refresh token")
    user = db.get(User, int(payload["sub"]))
    if user is None or not user.is_active or user.id != stored.user_id:
        raise UnauthorizedError("Invalid refresh token")
    stored.revoked = True
    return issue_tokens(db, user)


def revoke_refresh_token(db: Session, refresh_token: str, user: User) -> None:
    """Revoke a refresh token belonging to the user (idempotent)."""
    stored = db.scalar(
        select(RefreshToken).where(
            RefreshToken.token == hash_token(refresh_token), RefreshToken.user_id == user.id
        )
    )
    if stored is not None and not stored.revoked:
        stored.revoked = True
        db.commit()


def update_profile(db: Session, user: User, data: UserUpdate) -> User:
    """Update the user's profile fields."""
    if "full_name" in data.model_fields_set:
        user.full_name = data.full_name
    if data.password:
        user.hashed_password = hash_password(data.password)
    db.commit()
    db.refresh(user)
    return user


def get_or_create_oauth_user(db: Session, email: str, full_name: str | None, provider: str) -> User:
    """Find a user by email or create an OAuth-only one.

    Raises:
        UnauthorizedError: If the existing account is inactive.
    """
    email = email.lower()
    user = get_user_by_email(db, email)
    if user is None:
        user = User(
            email=email,
            full_name=full_name,
            oauth_provider=provider,
            is_verified=True,
            hashed_password=None,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        logger.info("OAuth user created id=%s provider=%s", user.id, provider)
    elif not user.is_active:
        raise UnauthorizedError("Account is disabled")
    elif not user.is_verified:
        # Google verified this email. The account was created by password signup with an
        # unverified email, so someone else may have set that password: discard it and
        # revoke any sessions so a pre-registration cannot hijack the real owner.
        user.is_verified = True
        user.hashed_password = None
        user.oauth_provider = provider
        db.query(RefreshToken).filter(
            RefreshToken.user_id == user.id, RefreshToken.revoked.is_(False)
        ).update({"revoked": True})
        db.commit()
    return user
