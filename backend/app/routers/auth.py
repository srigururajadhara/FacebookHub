"""Authentication endpoints (mounted at /auth)."""

import logging
from urllib.parse import urlencode

from authlib.integrations.base_client.errors import OAuthError
from fastapi import APIRouter, Depends, Request, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.auth.oauth import google_configured, oauth
from app.config import settings
from app.dependencies import get_current_user, get_db
from app.exceptions import BadRequestError, ExternalServiceError
from app.models import User
from app.rate_limit import limiter
from app.schemas.auth import (
    AuthResponse,
    RefreshRequest,
    TokenResponse,
    UserCreate,
    UserLogin,
    UserResponse,
    UserUpdate,
)
from app.services import auth_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])


def _auth_response(db: Session, user: User) -> AuthResponse:
    tokens = auth_service.issue_tokens(db, user)
    return AuthResponse(**tokens.model_dump(), user=UserResponse.model_validate(user))


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def register(request: Request, data: UserCreate, db: Session = Depends(get_db)) -> AuthResponse:
    """Create an account and return tokens."""
    user = auth_service.register_user(db, data)
    return _auth_response(db, user)


@router.post("/login", response_model=AuthResponse)
@limiter.limit("10/minute")
def login(request: Request, data: UserLogin, db: Session = Depends(get_db)) -> AuthResponse:
    """Authenticate with email/password and return tokens."""
    user = auth_service.authenticate_user(db, data.email, data.password)
    return _auth_response(db, user)


@router.post("/refresh", response_model=TokenResponse)
@limiter.limit("30/minute")
def refresh(request: Request, data: RefreshRequest, db: Session = Depends(get_db)) -> TokenResponse:
    """Exchange a refresh token for a new pair (the old one is revoked)."""
    return auth_service.refresh_tokens(db, data.refresh_token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    data: RefreshRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    """Revoke the given refresh token."""
    auth_service.revoke_refresh_token(db, data.refresh_token, user)


@router.get("/me", response_model=UserResponse)
def read_me(user: User = Depends(get_current_user)) -> User:
    """Return the current user."""
    return user


@router.put("/me", response_model=UserResponse)
def update_me(
    data: UserUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> User:
    """Update the current user's profile."""
    return auth_service.update_profile(db, user, data)


@router.get("/google")
async def google_login(request: Request) -> RedirectResponse:
    """Start Google OAuth; authlib stores a `state` value in the session (CSRF)."""
    if not google_configured():
        raise BadRequestError("Google OAuth is not configured")
    redirect_uri = str(request.url_for("google_callback"))
    response: RedirectResponse = await oauth.google.authorize_redirect(request, redirect_uri)
    return response


@router.get("/google/callback", name="google_callback")
async def google_callback(request: Request, db: Session = Depends(get_db)) -> RedirectResponse:
    """Handle the Google callback (state verified by authlib), then redirect to the frontend."""
    if not google_configured():
        raise BadRequestError("Google OAuth is not configured")
    try:
        token = await oauth.google.authorize_access_token(request)
    except OAuthError as exc:
        logger.warning("Google OAuth failed: %s", exc.error)
        return RedirectResponse(f"{settings.FRONTEND_URL}/login?error=oauth_failed")
    info = token.get("userinfo")
    if not info or not info.get("email"):
        raise ExternalServiceError("Google did not return an email")
    if info.get("email_verified") is not True:
        return RedirectResponse(f"{settings.FRONTEND_URL}/login?error=email_not_verified")
    user = auth_service.get_or_create_oauth_user(
        db, info["email"], info.get("name"), provider="google"
    )
    tokens = auth_service.issue_tokens(db, user)
    query = urlencode({"access_token": tokens.access_token, "refresh_token": tokens.refresh_token})
    # Fragment (#) is never sent to servers, so tokens stay out of access logs.
    return RedirectResponse(f"{settings.FRONTEND_URL}/login#{query}")
