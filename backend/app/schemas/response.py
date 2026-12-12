"""Pydantic schemas for the responses (reviews) module."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

SentimentLabelLiteral = Literal["positive", "neutral", "negative"]


class AnswerIn(BaseModel):
    """One submitted answer. `value` is int for rating, str for text/choice, bool|str for yes_no."""

    question_id: int
    value: int | str | bool | None = None


class ResponseCreate(BaseModel):
    """Public submission payload."""

    answers: list[AnswerIn] = Field(default_factory=list, max_length=100)
    overall_rating: int | None = Field(default=None, ge=1, le=5)
    respondent_name: str | None = Field(default=None, max_length=100)
    respondent_email: EmailStr | None = Field(default=None, max_length=255)


class ResponseSubmitted(BaseModel):
    """Result of a public submission."""

    id: int
    message: str = "Thank you for your feedback"


class AnswerOut(BaseModel):
    """Answer with question context."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    question_id: int
    question_text: str
    question_type: str
    value: str | None


class SentimentOut(BaseModel):
    """Sentiment analysis result."""

    model_config = ConfigDict(from_attributes=True)

    label: SentimentLabelLiteral
    score: float
    summary: str | None = None
    analyzed_at: datetime | None = None


class ResponseListItem(BaseModel):
    """Row in the responses inbox."""

    id: int
    form_id: int
    overall_rating: int | None
    respondent_name: str | None
    respondent_email: str | None
    submitted_at: datetime
    preview: str | None = None
    sentiment: SentimentOut | None = None


class ResponseDetail(ResponseListItem):
    """Full response with answers."""

    answers: list[AnswerOut]


class ResponseListOut(BaseModel):
    """Paginated list of responses."""

    items: list[ResponseListItem]
    total: int
    page: int
    page_size: int
    pages: int


class ResponseFilters(BaseModel):
    """Documented filter set for listing (parsed from query params)."""

    date_from: date | None = None
    date_to: date | None = None
    rating: int | None = Field(default=None, ge=1, le=5)
    sentiment: SentimentLabelLiteral | None = None
