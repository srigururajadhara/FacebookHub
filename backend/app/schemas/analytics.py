"""Pydantic schemas for the analytics dashboard."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict

SentimentLabelName = Literal["positive", "neutral", "negative"]


class SentimentBucket(BaseModel):
    """Count and percentage (0-100, 1 decimal) for one sentiment bucket."""

    count: int
    percentage: float


class SentimentBreakdown(BaseModel):
    """Sentiment split across all matching responses."""

    positive: SentimentBucket
    neutral: SentimentBucket
    negative: SentimentBucket
    unanalyzed: SentimentBucket


class RecentFeedbackItem(BaseModel):
    """A recent response shown on the dashboard."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    form_id: int
    form_title: str
    overall_rating: int | None
    summary_or_text_snippet: str | None
    sentiment_label: SentimentLabelName | None
    submitted_at: datetime


class AnalyticsOverview(BaseModel):
    """Response body of GET /analytics/overview."""

    total_responses: int
    average_rating: float | None
    sentiment: SentimentBreakdown
    recent_feedback: list[RecentFeedbackItem]


class TrendPoint(BaseModel):
    """Responses count for one day/week bucket (start date of the bucket)."""

    date: date
    count: int
