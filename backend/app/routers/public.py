"""Public (unauthenticated) endpoints. The reviews agent adds submit elsewhere."""

import logging

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.dependencies import get_db
from app.schemas.form import PublicFormOut
from app.services import form_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/public", tags=["public"])


@router.get("/forms/{slug}", response_model=PublicFormOut)
def get_public_form(slug: str, db: Session = Depends(get_db)) -> PublicFormOut:
    """Return the public definition of an active form (404 otherwise)."""
    return PublicFormOut.model_validate(form_service.get_public_form(db, slug))
