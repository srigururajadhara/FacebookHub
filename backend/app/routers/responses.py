"""Responses (reviews) endpoints. Registered by main.py under /api/v1."""

import logging
from datetime import date
from typing import Literal

from fastapi import APIRouter, BackgroundTasks, Depends, Query, Request, Response, status
from sqlalchemy.orm import Session

from app import models
from app.dependencies import get_current_user, get_db
from app.rate_limit import limiter
from app.schemas.response import (
    ResponseCreate,
    ResponseDetail,
    ResponseListOut,
    ResponseSubmitted,
)
from app.services import response_service

logger = logging.getLogger(__name__)

router = APIRouter(tags=["responses"])


def _run_sentiment(response_id: int) -> None:
    """Run sentiment analysis; never raises (submission must not depend on it)."""
    try:
        from app.services.sentiment import analyze_response_background

        analyze_response_background(response_id)
    except Exception:
        logger.exception("Sentiment background task failed for response %s", response_id)


@router.post(
    "/public/forms/{slug}/responses",
    response_model=ResponseSubmitted,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("10/minute")
def submit_response(
    request: Request,
    slug: str,
    payload: ResponseCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
) -> ResponseSubmitted:
    """Submit feedback to an active form (no auth, rate limited)."""
    created = response_service.create_response(db, slug, payload)
    background_tasks.add_task(_run_sentiment, created.id)
    return ResponseSubmitted(id=created.id)


@router.get("/forms/{form_id}/responses", response_model=ResponseListOut)
def list_responses(
    form_id: int,
    date_from: date | None = None,
    date_to: date | None = None,
    rating: int | None = Query(default=None, ge=1, le=5),
    sentiment: Literal["positive", "neutral", "negative"] | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
) -> ResponseListOut:
    """List responses of an owned form with filters and pagination."""
    return response_service.list_responses(
        db,
        form_id,
        current_user.id,
        date_from=date_from,
        date_to=date_to,
        rating=rating,
        sentiment=sentiment,
        page=page,
        page_size=page_size,
    )


@router.get("/responses/{response_id}", response_model=ResponseDetail)
def get_response(
    response_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
) -> ResponseDetail:
    """Response detail with answers and sentiment."""
    return response_service.get_response_detail(db, response_id, current_user.id)


@router.delete("/responses/{response_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_response(
    response_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
) -> Response:
    """Delete an owned response."""
    response_service.delete_response(db, response_id, current_user.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
