"""Business logic for responses (submission, listing, detail, deletion)."""

import logging
import math
from datetime import UTC, date, datetime, time, timedelta
from typing import Any

import bleach
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.exceptions import ForbiddenError, NotFoundError, ValidationFailedError
from app.models import (
    Answer,
    Form,
    FormStatus,
    Question,
    QuestionType,
    Response,
    SentimentLabel,
    SentimentResult,
)
from app.schemas.response import (
    AnswerOut,
    ResponseCreate,
    ResponseDetail,
    ResponseListItem,
    ResponseListOut,
    SentimentOut,
)

logger = logging.getLogger(__name__)

MAX_TEXT_LENGTH = 2000
MAX_CHOICE_LENGTH = 500
MAX_PAGE_SIZE = 100


def sanitize_text(value: str) -> str:
    """Strip all HTML from free text and normalise whitespace."""
    cleaned = bleach.clean(value, tags=[], attributes={}, strip=True)
    return str(cleaned).replace("&amp;", "&").strip()


def _option_values(options: Any) -> list[str]:
    """Extract allowed option strings from a question's JSON options."""
    if not options:
        return []
    if isinstance(options, dict):
        options = options.get("choices") or options.get("options") or []
    result: list[str] = []
    for opt in options if isinstance(options, list) else []:
        if isinstance(opt, dict):
            raw = opt.get("value", opt.get("label"))
            if raw is not None:
                result.append(str(raw))
        else:
            result.append(str(opt))
    return result


def _normalize_answer(question: Question, raw: Any) -> str | None:
    """Validate one raw value for a question; return the stored string (None if empty)."""
    if raw is None or (isinstance(raw, str) and not raw.strip()):
        return None
    qtype = question.type
    err = f"Invalid answer for question {question.id}"
    if qtype == QuestionType.rating:
        if isinstance(raw, bool):
            raise ValidationFailedError(f"{err}: rating must be 1-5")
        try:
            num = int(raw)
        except (TypeError, ValueError):
            raise ValidationFailedError(f"{err}: rating must be 1-5") from None
        if not 1 <= num <= 5:
            raise ValidationFailedError(f"{err}: rating must be 1-5")
        return str(num)
    if qtype == QuestionType.yes_no:
        if isinstance(raw, bool):
            return "yes" if raw else "no"
        if isinstance(raw, str) and raw.strip().lower() in ("yes", "no"):
            return raw.strip().lower()
        raise ValidationFailedError(f"{err}: must be yes or no")
    if not isinstance(raw, str):
        raise ValidationFailedError(f"{err}: must be a string")
    text = sanitize_text(raw)
    if not text:
        return None
    if qtype == QuestionType.multiple_choice:
        if len(text) > MAX_CHOICE_LENGTH:
            raise ValidationFailedError(f"{err}: too long")
        allowed = _option_values(question.options)
        if raw.strip() not in allowed and text not in allowed:
            raise ValidationFailedError(f"{err}: not a valid option")
        return raw.strip() if raw.strip() in allowed else text
    if len(text) > MAX_TEXT_LENGTH:
        raise ValidationFailedError(f"{err}: max {MAX_TEXT_LENGTH} characters")
    return text


def create_response(db: Session, slug: str, payload: ResponseCreate) -> Response:
    """Validate and persist a public submission for an active form."""
    form = db.scalar(select(Form).where(Form.slug == slug).options(selectinload(Form.questions)))
    if form is None or form.status == FormStatus.draft:
        raise NotFoundError("Form not found")
    if form.status != FormStatus.active:
        raise ForbiddenError("This form is no longer accepting responses")

    questions = {q.id: q for q in form.questions}
    seen: set[int] = set()
    stored: dict[int, str] = {}
    for ans in payload.answers:
        question = questions.get(ans.question_id)
        if question is None:
            raise ValidationFailedError(f"Unknown question id {ans.question_id}")
        if ans.question_id in seen:
            raise ValidationFailedError(f"Duplicate answer for question {ans.question_id}")
        seen.add(ans.question_id)
        value = _normalize_answer(question, ans.value)
        if value is not None:
            stored[question.id] = value

    missing = [q.id for q in form.questions if q.required and q.id not in stored]
    if missing:
        raise ValidationFailedError(f"Missing required answers for questions: {missing}")
    if not stored and payload.overall_rating is None:
        raise ValidationFailedError("At least one answer is required")

    overall = payload.overall_rating
    if overall is None:
        for q in form.questions:  # ordered by position
            if q.type == QuestionType.rating and q.id in stored:
                overall = int(stored[q.id])
                break

    name = sanitize_text(payload.respondent_name) if payload.respondent_name else None
    response = Response(
        form_id=form.id,
        overall_rating=overall,
        respondent_name=name or None,
        respondent_email=str(payload.respondent_email) if payload.respondent_email else None,
        answers=[Answer(question_id=qid, value=val) for qid, val in stored.items()],
    )
    db.add(response)
    db.commit()
    db.refresh(response)
    logger.info("Response %s submitted for form %s", response.id, form.id)
    return response


def _get_owned_form(db: Session, form_id: int, user_id: int) -> Form:
    """Return the form if owned by the user, else 404 (no existence leak)."""
    form = db.get(Form, form_id)
    if form is None or form.user_id != user_id:
        raise NotFoundError("Form not found")
    return form


def _sentiment_out(result: SentimentResult | None) -> SentimentOut | None:
    if result is None:
        return None
    label = result.label.value if isinstance(result.label, SentimentLabel) else str(result.label)
    return SentimentOut(
        label=label,
        score=result.score,
        summary=result.summary,
        analyzed_at=result.analyzed_at,
    )


def _preview(response: Response) -> str | None:
    """First text-type answer, truncated, for the inbox table."""
    for ans in sorted(response.answers, key=lambda a: a.question.position):
        if ans.question.type == QuestionType.text and ans.value:
            return ans.value[:140]
    return None


def _to_item(response: Response) -> ResponseListItem:
    return ResponseListItem(
        id=response.id,
        form_id=response.form_id,
        overall_rating=response.overall_rating,
        respondent_name=response.respondent_name,
        respondent_email=response.respondent_email,
        submitted_at=response.submitted_at,
        preview=_preview(response),
        sentiment=_sentiment_out(response.sentiment),
    )


def _to_detail(response: Response) -> ResponseDetail:
    answers = [
        AnswerOut(
            id=a.id,
            question_id=a.question_id,
            question_text=a.question.text,
            question_type=a.question.type.value,
            value=a.value,
        )
        for a in sorted(response.answers, key=lambda a: (a.question.position, a.question.id))
    ]
    return ResponseDetail(**_to_item(response).model_dump(), answers=answers)


def list_responses(
    db: Session,
    form_id: int,
    user_id: int,
    *,
    date_from: date | None,
    date_to: date | None,
    rating: int | None,
    sentiment: str | None,
    page: int,
    page_size: int,
) -> ResponseListOut:
    """Paginated, filtered responses of an owned form (newest first)."""
    _get_owned_form(db, form_id, user_id)
    page = max(page, 1)
    page_size = min(max(page_size, 1), MAX_PAGE_SIZE)

    conditions: list[Any] = [Response.form_id == form_id]
    if date_from:
        conditions.append(
            Response.submitted_at >= datetime.combine(date_from, time.min, tzinfo=UTC)
        )
    if date_to:
        conditions.append(
            Response.submitted_at
            < datetime.combine(date_to + timedelta(days=1), time.min, tzinfo=UTC)
        )
    if rating is not None:
        conditions.append(Response.overall_rating == rating)
    if sentiment:
        conditions.append(
            Response.id.in_(
                select(SentimentResult.response_id).where(
                    SentimentResult.label == SentimentLabel(sentiment)
                )
            )
        )

    total = db.scalar(select(func.count()).select_from(Response).where(*conditions)) or 0
    rows = db.scalars(
        select(Response)
        .where(*conditions)
        .options(
            selectinload(Response.answers).selectinload(Answer.question),
            selectinload(Response.sentiment),
        )
        .order_by(Response.submitted_at.desc(), Response.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return ResponseListOut(
        items=[_to_item(r) for r in rows],
        total=total,
        page=page,
        page_size=page_size,
        pages=math.ceil(total / page_size) if total else 0,
    )


def _get_owned_response(db: Session, response_id: int, user_id: int) -> Response:
    response = db.scalar(
        select(Response)
        .join(Form, Form.id == Response.form_id)
        .where(Response.id == response_id, Form.user_id == user_id)
        .options(
            selectinload(Response.answers).selectinload(Answer.question),
            selectinload(Response.sentiment),
        )
    )
    if response is None:
        raise NotFoundError("Response not found")
    return response


def get_response_detail(db: Session, response_id: int, user_id: int) -> ResponseDetail:
    """Detail of an owned response including answers and sentiment."""
    return _to_detail(_get_owned_response(db, response_id, user_id))


def delete_response(db: Session, response_id: int, user_id: int) -> None:
    """Delete an owned response."""
    response = _get_owned_response(db, response_id, user_id)
    db.delete(response)
    db.commit()
    logger.info("Response %s deleted by user %s", response_id, user_id)
