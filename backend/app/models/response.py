"""Response model."""

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.answer import Answer
    from app.models.form import Form
    from app.models.sentiment_result import SentimentResult


class Response(Base):
    """A submitted feedback response to a form."""

    __tablename__ = "responses"
    __table_args__ = (
        Index("ix_responses_form_id_submitted_at", "form_id", "submitted_at"),
        CheckConstraint(
            "overall_rating IS NULL OR (overall_rating BETWEEN 1 AND 5)",
            name="ck_responses_overall_rating_range",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    form_id: Mapped[int] = mapped_column(ForeignKey("forms.id", ondelete="CASCADE"), nullable=False)
    overall_rating: Mapped[int | None] = mapped_column(Integer, nullable=True)
    respondent_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    respondent_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    form: Mapped["Form"] = relationship(back_populates="responses")
    answers: Mapped[list["Answer"]] = relationship(
        back_populates="response", cascade="all, delete-orphan", passive_deletes=True
    )
    sentiment: Mapped["SentimentResult | None"] = relationship(
        back_populates="response",
        cascade="all, delete-orphan",
        passive_deletes=True,
        uselist=False,
    )
