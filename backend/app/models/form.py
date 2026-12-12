"""Form model."""

import enum
from typing import TYPE_CHECKING

from sqlalchemy import Enum, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.question import Question
    from app.models.response import Response
    from app.models.user import User


class FormStatus(enum.StrEnum):
    """Lifecycle status of a form."""

    draft = "draft"
    active = "active"
    closed = "closed"


class Form(Base, TimestampMixin):
    """Feedback form owned by a user."""

    __tablename__ = "forms"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    slug: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    status: Mapped[FormStatus] = mapped_column(
        Enum(FormStatus, name="form_status", values_callable=lambda e: [m.value for m in e]),
        default=FormStatus.draft,
        server_default=FormStatus.draft.value,
        nullable=False,
    )

    user: Mapped["User"] = relationship(back_populates="forms")
    questions: Mapped[list["Question"]] = relationship(
        back_populates="form",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="Question.position",
    )
    responses: Mapped[list["Response"]] = relationship(
        back_populates="form", cascade="all, delete-orphan", passive_deletes=True
    )
