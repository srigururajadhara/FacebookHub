"""Authenticated forms endpoints."""

import logging
from typing import Literal
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.config import settings
from app.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.form import FormCreate, FormListItem, FormOut, FormUpdate
from app.services import form_service
from app.services.qr import generate_qr

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/forms", tags=["forms"])


@router.get("", response_model=list[FormListItem])
def list_forms(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> list[FormListItem]:
    """List the current user's forms."""
    return form_service.list_forms(db, user)


@router.post("", response_model=FormOut, status_code=status.HTTP_201_CREATED)
def create_form(
    data: FormCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> FormOut:
    """Create a form with nested questions."""
    return FormOut.model_validate(form_service.create_form(db, user, data))


@router.get("/{form_id}", response_model=FormOut)
def get_form(
    form_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> FormOut:
    """Get one form (owner only)."""
    return FormOut.model_validate(form_service.get_form(db, user, form_id))


@router.put("/{form_id}", response_model=FormOut)
def update_form(
    form_id: int,
    data: FormUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> FormOut:
    """Update a form and its questions."""
    return FormOut.model_validate(form_service.update_form(db, user, form_id, data))


@router.delete("/{form_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_form(
    form_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> Response:
    """Delete a form."""
    form_service.delete_form(db, user, form_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


def _public_base_url(requested: str | None) -> str:
    """Return the origin to encode in QR codes.

    The frontend passes the address the owner is browsing, so QR codes work behind a tunnel or
    a real domain without reconfiguring. Anything that is not a plain http(s) origin falls back
    to the configured FRONTEND_URL.
    """
    if requested:
        parsed = urlparse(requested)
        if parsed.scheme in ("http", "https") and parsed.netloc and not parsed.path.strip("/"):
            return f"{parsed.scheme}://{parsed.netloc}"
    return settings.FRONTEND_URL.rstrip("/")


@router.get("/{form_id}/qr")
def get_form_qr(
    form_id: int,
    format: Literal["png", "svg"] = Query(default="png"),  # noqa: A002
    base_url: str | None = Query(default=None, max_length=200),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Response:
    """Return a QR code image encoding the public form URL."""
    form = form_service.get_form(db, user, form_id)
    url = f"{_public_base_url(base_url)}/f/{form.slug}"
    content = generate_qr(url, format)
    media = "image/svg+xml" if format == "svg" else "image/png"
    return Response(
        content=content,
        media_type=media,
        headers={"Content-Disposition": f'inline; filename="form-{form.id}-qr.{format}"'},
    )
