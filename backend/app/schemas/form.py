"""Pydantic schemas for the forms module."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.form import FormStatus
from app.models.question import QuestionType

MAX_QUESTIONS = 50
MAX_OPTIONS = 10


class QuestionBase(BaseModel):
    """Fields shared by question input schemas."""

    text: str = Field(min_length=1, max_length=500)
    type: QuestionType
    options: list[str] | None = None
    required: bool = False
    position: int | None = Field(default=None, ge=0, le=1000)

    @field_validator("text")
    @classmethod
    def _strip_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("text must not be blank")
        return value

    @model_validator(mode="after")
    def _validate_options(self) -> "QuestionBase":
        if self.type == QuestionType.multiple_choice:
            opts = [o.strip() for o in (self.options or [])]
            if not (2 <= len(opts) <= MAX_OPTIONS):
                raise ValueError(f"multiple_choice requires 2-{MAX_OPTIONS} options")
            if any(not o or len(o) > 100 for o in opts):
                raise ValueError("options must be 1-100 characters each")
            if len({o.lower() for o in opts}) != len(opts):
                raise ValueError("options must be unique")
            self.options = opts
        elif self.options:
            raise ValueError("options are only allowed for multiple_choice questions")
        else:
            self.options = None
        return self


class QuestionCreate(QuestionBase):
    """Question payload for create; also used (with optional id) for update."""

    id: int | None = Field(
        default=None, description="Existing question id to update in place (PUT only)"
    )


class QuestionOut(BaseModel):
    """Question as returned to the owner."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    text: str
    type: QuestionType
    options: list[str] | None
    required: bool
    position: int


class PublicQuestionOut(QuestionOut):
    """Question as returned on the public endpoint (same fields)."""


def _validate_question_list(questions: list[QuestionCreate]) -> list[QuestionCreate]:
    if len(questions) > MAX_QUESTIONS:
        raise ValueError(f"A form can have at most {MAX_QUESTIONS} questions")
    return questions


class FormCreate(BaseModel):
    """Payload to create a form."""

    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    status: FormStatus = FormStatus.draft
    questions: list[QuestionCreate] = Field(default_factory=list)

    @field_validator("title")
    @classmethod
    def _strip_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("title must not be blank")
        return value

    @field_validator("questions")
    @classmethod
    def _check_questions(cls, value: list[QuestionCreate]) -> list[QuestionCreate]:
        return _validate_question_list(value)


class FormUpdate(BaseModel):
    """Payload to update a form. Omitted fields are unchanged.

    If `questions` is provided it is the full desired list: items with an `id`
    are updated in place, items without are created, missing ones are deleted.
    """

    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    status: FormStatus | None = None
    questions: list[QuestionCreate] | None = None

    @field_validator("title")
    @classmethod
    def _strip_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            raise ValueError("title must not be blank")
        return value

    @field_validator("questions")
    @classmethod
    def _check_questions(cls, value: list[QuestionCreate] | None) -> list[QuestionCreate] | None:
        return None if value is None else _validate_question_list(value)


class FormOut(BaseModel):
    """Full form (owner view)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    slug: str
    status: FormStatus
    created_at: datetime
    updated_at: datetime
    questions: list[QuestionOut]


class FormListItem(BaseModel):
    """Form summary for the list view."""

    id: int
    title: str
    description: str | None
    slug: str
    status: FormStatus
    created_at: datetime
    updated_at: datetime
    question_count: int
    response_count: int


class PublicFormOut(BaseModel):
    """Public form definition. Never exposes owner data."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    slug: str
    questions: list[PublicQuestionOut]
