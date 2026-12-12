"""Analytics dashboard endpoints."""

import logging
from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.dependencies import get_current_user, get_db
from app.models import User
from app.schemas.analytics import AnalyticsOverview, TrendPoint
from app.services import analytics as analytics_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/overview", response_model=AnalyticsOverview)
def overview(
    form_id: int | None = Query(None, ge=1),
    date_from: date | None = None,
    date_to: date | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AnalyticsOverview:
    """Totals, average rating, sentiment split and last 10 responses for the user's forms."""
    return analytics_service.get_overview(db, current_user.id, form_id, date_from, date_to)


@router.get("/trends", response_model=list[TrendPoint])
def trends(
    form_id: int | None = Query(None, ge=1),
    date_from: date | None = None,
    date_to: date | None = None,
    interval: Literal["day", "week"] = "day",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[TrendPoint]:
    """Zero-filled response counts grouped by day or week."""
    return analytics_service.get_trends(db, current_user.id, form_id, date_from, date_to, interval)
