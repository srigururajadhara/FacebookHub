"""Sentiment schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.sentiment_result import SentimentLabel


class SentimentAnalysis(BaseModel):
    """Validated structured output of the LLM."""

    label: SentimentLabel
    score: float
    summary: str = Field(default="", max_length=1000)

    @field_validator("score")
    @classmethod
    def _clamp(cls, v: float) -> float:
        if v != v:  # NaN
            raise ValueError("score is NaN")
        return max(-1.0, min(1.0, v))

    @field_validator("summary", mode="before")
    @classmethod
    def _summary(cls, v: object) -> object:
        if v is None:
            return ""
        return v[:1000] if isinstance(v, str) else v


class SentimentResultRead(BaseModel):
    """Stored sentiment result."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    response_id: int
    label: SentimentLabel
    score: float
    summary: str | None = None
    model: str | None = None
    analyzed_at: datetime


class SentimentCounts(BaseModel):
    """Counts per label."""

    positive: int = 0
    neutral: int = 0
    negative: int = 0


class FormSentimentSummary(BaseModel):
    """Aggregated sentiment for a form."""

    form_id: int
    counts: SentimentCounts
    total: int
