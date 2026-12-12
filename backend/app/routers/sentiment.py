"""Sentiment endpoints (registered under /api/v1 by main)."""

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.dependencies import get_current_user, get_db
from app.exceptions import ForbiddenError, NotFoundError
from app.models import Form, Response, SentimentResult, User
from app.rate_limit import limiter
from app.schemas.sentiment import FormSentimentSummary, SentimentCounts, SentimentResultRead
from app.services import sentiment as service

router = APIRouter(tags=["sentiment"])


@router.post("/responses/{response_id}/analyze", response_model=SentimentResultRead)
@limiter.limit("10/minute")
def analyze_response(
    request: Request,
    response_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> SentimentResult:
    response = service.load_response(db, response_id)
    if response is None:
        raise NotFoundError("Response not found")
    form = db.get(Form, response.form_id)
    if form is None:
        raise NotFoundError("Form not found")
    if form.user_id != user.id:
        raise ForbiddenError()
    return service.analyze_response(db, response)


@router.get("/forms/{form_id}/sentiment", response_model=FormSentimentSummary)
def form_sentiment(
    form_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> FormSentimentSummary:
    form = db.get(Form, form_id)
    if form is None:
        raise NotFoundError("Form not found")
    if form.user_id != user.id:
        raise ForbiddenError()
    rows = db.execute(
        select(SentimentResult.label, func.count())
        .join(Response, Response.id == SentimentResult.response_id)
        .where(Response.form_id == form_id)
        .group_by(SentimentResult.label)
    ).all()
    data = {label.value: count for label, count in rows}
    counts = SentimentCounts(**data)
    return FormSentimentSummary(
        form_id=form_id, counts=counts, total=counts.positive + counts.neutral + counts.negative
    )
