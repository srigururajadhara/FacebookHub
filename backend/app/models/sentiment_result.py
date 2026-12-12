"""SentimentResult model."""

import enum
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, Enum, Float, ForeignKey, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.response import Response


class SentimentLabel(enum.StrEnum):
    """Sentiment classification."""

    positive = "positive"
    neutral = "neutral"
    negative = "negative"


class SentimentResult(Base):
    """AI sentiment analysis result for a response (one per response)."""

    __tablename__ = "sentiment_results"
    __table_args__ = (
        CheckConstraint("score BETWEEN -1.0 AND 1.0", name="ck_sentiment_results_score_range"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    response_id: Mapped[int] = mapped_column(
        ForeignKey("responses.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    label: Mapped[SentimentLabel] = mapped_column(
        Enum(
            SentimentLabel, name="sentiment_label", values_callable=lambda e: [m.value for m in e]
        ),
        index=True,
        nullable=False,
    )
    score: Mapped[float] = mapped_column(Float, nullable=False)
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    model: Mapped[str | None] = mapped_column(String(100), nullable=True)
    analyzed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    response: Mapped["Response"] = relationship(back_populates="sentiment")
