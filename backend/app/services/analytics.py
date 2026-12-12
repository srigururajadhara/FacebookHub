"""Analytics aggregation logic. All queries are SQL aggregates scoped to the user's forms."""

import logging
from datetime import UTC, date, datetime, time, timedelta
from typing import Any, Literal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.exceptions import BadRequestError, NotFoundError
from app.models import Answer, Form, Question, QuestionType, Response, SentimentResult
from app.schemas.analytics import (
    AnalyticsOverview,
    RecentFeedbackItem,
    SentimentBreakdown,
    SentimentBucket,
    TrendPoint,
)

logger = logging.getLogger(__name__)

RECENT_LIMIT = 10
SNIPPET_LENGTH = 140
MAX_TREND_POINTS = 400

Interval = Literal["day", "week"]


def validate_filters(
    db: Session, user_id: int, form_id: int | None, date_from: date | None, date_to: date | None
) -> None:
    """Validate the date range and that form_id (if given) belongs to the user."""
    if date_from and date_to and date_from > date_to:
        raise BadRequestError("date_from must be on or before date_to")
    if form_id is not None:
        owned = db.scalar(select(Form.id).where(Form.id == form_id, Form.user_id == user_id))
        if owned is None:
            raise NotFoundError("Form not found")


def _apply_filters(
    stmt: Any,
    user_id: int,
    form_id: int | None,
    date_from: date | None,
    date_to: date | None,
) -> Any:
    """Restrict a statement already joined Response->Form to the user and filters."""
    stmt = stmt.where(Form.user_id == user_id)
    if form_id is not None:
        stmt = stmt.where(Response.form_id == form_id)
    if date_from is not None:
        stmt = stmt.where(
            Response.submitted_at >= datetime.combine(date_from, time.min, tzinfo=UTC)
        )
    if date_to is not None:
        end = datetime.combine(date_to + timedelta(days=1), time.min, tzinfo=UTC)
        stmt = stmt.where(Response.submitted_at < end)
    return stmt


def _pct(count: int, total: int) -> float:
    return round(count * 100 / total, 1) if total else 0.0


def get_overview(
    db: Session, user_id: int, form_id: int | None, date_from: date | None, date_to: date | None
) -> AnalyticsOverview:
    """Total responses, average rating, sentiment split and the 10 latest responses."""
    validate_filters(db, user_id, form_id, date_from, date_to)

    totals_stmt = _apply_filters(
        select(func.count(Response.id), func.avg(Response.overall_rating)).join(
            Form, Form.id == Response.form_id
        ),
        user_id,
        form_id,
        date_from,
        date_to,
    )
    total, avg = db.execute(totals_stmt).one()
    total = int(total or 0)

    sent_stmt = _apply_filters(
        select(SentimentResult.label, func.count(SentimentResult.id))
        .join(Response, Response.id == SentimentResult.response_id)
        .join(Form, Form.id == Response.form_id)
        .group_by(SentimentResult.label),
        user_id,
        form_id,
        date_from,
        date_to,
    )
    counts: dict[str, int] = {"positive": 0, "neutral": 0, "negative": 0}
    for label, cnt in db.execute(sent_stmt).all():
        counts[getattr(label, "value", str(label))] = int(cnt)
    unanalyzed = max(total - sum(counts.values()), 0)

    def bucket(n: int) -> SentimentBucket:
        return SentimentBucket(count=n, percentage=_pct(n, total))

    sentiment = SentimentBreakdown(
        positive=bucket(counts["positive"]),
        neutral=bucket(counts["neutral"]),
        negative=bucket(counts["negative"]),
        unanalyzed=bucket(unanalyzed),
    )

    # First text answer (by question position) as fallback snippet; correlated subquery, no N+1.
    first_text = (
        select(Answer.value)
        .join(Question, Question.id == Answer.question_id)
        .where(
            Answer.response_id == Response.id,
            Question.type == QuestionType.text,
            Answer.value.is_not(None),
            Answer.value != "",
        )
        .order_by(Question.position, Question.id)
        .limit(1)
        .scalar_subquery()
    )
    recent_stmt = (
        _apply_filters(
            select(
                Response.id,
                Response.form_id,
                Form.title,
                Response.overall_rating,
                SentimentResult.summary,
                first_text.label("text_value"),
                SentimentResult.label,
                Response.submitted_at,
            )
            .join(Form, Form.id == Response.form_id)
            .outerjoin(SentimentResult, SentimentResult.response_id == Response.id),
            user_id,
            form_id,
            date_from,
            date_to,
        )
        .order_by(Response.submitted_at.desc(), Response.id.desc())
        .limit(RECENT_LIMIT)
    )

    recent: list[RecentFeedbackItem] = []
    for rid, fid, title, rating, summary, text_value, label, submitted in db.execute(recent_stmt):
        snippet = summary or text_value
        if snippet and len(snippet) > SNIPPET_LENGTH:
            snippet = snippet[: SNIPPET_LENGTH - 1].rstrip() + "…"
        recent.append(
            RecentFeedbackItem(
                id=rid,
                form_id=fid,
                form_title=title,
                overall_rating=rating,
                summary_or_text_snippet=snippet,
                sentiment_label=getattr(label, "value", label) if label is not None else None,
                submitted_at=submitted,
            )
        )

    logger.info("analytics overview user=%s form=%s total=%s", user_id, form_id, total)
    return AnalyticsOverview(
        total_responses=total,
        average_rating=round(float(avg), 2) if avg is not None else None,
        sentiment=sentiment,
        recent_feedback=recent,
    )


def get_trends(
    db: Session,
    user_id: int,
    form_id: int | None,
    date_from: date | None,
    date_to: date | None,
    interval: Interval,
) -> list[TrendPoint]:
    """Response counts per day/week (UTC), zero-filled between the range bounds."""
    validate_filters(db, user_id, form_id, date_from, date_to)

    bucket = func.date_trunc(interval, func.timezone("UTC", Response.submitted_at))
    stmt = (
        _apply_filters(
            select(bucket.label("bucket"), func.count(Response.id)).join(
                Form, Form.id == Response.form_id
            ),
            user_id,
            form_id,
            date_from,
            date_to,
        )
        .group_by(bucket)
        .order_by(bucket)
    )
    found: dict[date, int] = {}
    for b, cnt in db.execute(stmt).all():
        found[b.date() if isinstance(b, datetime) else b] = int(cnt)

    if not found and not (date_from and date_to):
        return []

    start = date_from or min(found)
    end = date_to or (datetime.now(UTC).date() if date_from else max(found))
    if interval == "week":
        start -= timedelta(days=start.weekday())
    if start > end:
        return []
    step = timedelta(days=7 if interval == "week" else 1)
    if (end - start) / step > MAX_TREND_POINTS:
        raise BadRequestError("Date range too large for the selected interval")

    points: list[TrendPoint] = []
    cur = start
    while cur <= end:
        points.append(TrendPoint(date=cur, count=found.get(cur, 0)))
        cur += step
    return points
