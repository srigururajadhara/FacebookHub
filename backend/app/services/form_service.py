"""Business logic for forms. All queries are scoped to the owning user."""

import logging
import secrets

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.exceptions import NotFoundError
from app.models.form import Form, FormStatus
from app.models.question import Question
from app.models.response import Response
from app.models.user import User
from app.schemas.form import FormCreate, FormListItem, FormUpdate, QuestionCreate

logger = logging.getLogger(__name__)


def _generate_slug(db: Session) -> str:
    """Return a random URL-safe slug not yet used by any form."""
    for _ in range(10):
        slug = secrets.token_urlsafe(8)
        if db.scalar(select(Form.id).where(Form.slug == slug)) is None:
            return slug
    return secrets.token_urlsafe(16)


def _apply_positions(items: list[QuestionCreate]) -> list[tuple[int, QuestionCreate]]:
    """Return (position, question) pairs ordered by position then input order."""
    indexed = sorted(
        enumerate(items),
        key=lambda p: (p[1].position if p[1].position is not None else p[0], p[0]),
    )
    return [(pos, q) for pos, (_, q) in enumerate(indexed)]


def list_forms(db: Session, user: User) -> list[FormListItem]:
    """List the user's forms (newest first) with question and response counts."""
    q_count = (
        select(func.count(Question.id))
        .where(Question.form_id == Form.id)
        .correlate(Form)
        .scalar_subquery()
    )
    r_count = (
        select(func.count(Response.id))
        .where(Response.form_id == Form.id)
        .correlate(Form)
        .scalar_subquery()
    )
    rows = db.execute(
        select(Form, q_count, r_count)
        .where(Form.user_id == user.id)
        .order_by(Form.created_at.desc(), Form.id.desc())
    ).all()
    return [
        FormListItem(
            id=f.id,
            title=f.title,
            description=f.description,
            slug=f.slug,
            status=f.status,
            created_at=f.created_at,
            updated_at=f.updated_at,
            question_count=int(qc or 0),
            response_count=int(rc or 0),
        )
        for f, qc, rc in rows
    ]


def get_form(db: Session, user: User, form_id: int) -> Form:
    """Fetch a form owned by `user` with questions eager-loaded, else 404."""
    form = db.scalar(
        select(Form)
        .where(Form.id == form_id, Form.user_id == user.id)
        .options(selectinload(Form.questions))
    )
    if form is None:
        raise NotFoundError("Form not found")
    return form


def create_form(db: Session, user: User, data: FormCreate) -> Form:
    """Create a form with its questions."""
    form = Form(
        user_id=user.id,
        title=data.title,
        description=data.description,
        status=data.status,
        slug=_generate_slug(db),
    )
    for pos, q in _apply_positions(data.questions):
        form.questions.append(
            Question(text=q.text, type=q.type, options=q.options, required=q.required, position=pos)
        )
    db.add(form)
    db.commit()
    logger.info("Form created id=%s user_id=%s", form.id, user.id)
    return get_form(db, user, form.id)


def update_form(db: Session, user: User, form_id: int, data: FormUpdate) -> Form:
    """Update a form; sync questions in place when a list is supplied."""
    form = get_form(db, user, form_id)
    fields = data.model_fields_set
    if "title" in fields and data.title is not None:
        form.title = data.title
    if "description" in fields:
        form.description = data.description
    if "status" in fields and data.status is not None:
        form.status = data.status

    if data.questions is not None:
        existing = {q.id: q for q in form.questions}
        keep: set[int] = set()
        for pos, item in _apply_positions(data.questions):
            if item.id is not None:
                question = existing.get(item.id)
                if question is None:
                    raise NotFoundError(f"Question {item.id} not found in this form")
                keep.add(question.id)
                question.text = item.text
                question.type = item.type
                question.options = item.options
                question.required = item.required
                question.position = pos
            else:
                form.questions.append(
                    Question(
                        text=item.text,
                        type=item.type,
                        options=item.options,
                        required=item.required,
                        position=pos,
                    )
                )
        for qid, question in existing.items():
            if qid not in keep:
                form.questions.remove(question)
    db.commit()
    logger.info("Form updated id=%s user_id=%s", form_id, user.id)
    db.expire_all()
    return get_form(db, user, form_id)


def delete_form(db: Session, user: User, form_id: int) -> None:
    """Delete a form owned by the user."""
    form = get_form(db, user, form_id)
    db.delete(form)
    db.commit()
    logger.info("Form deleted id=%s user_id=%s", form_id, user.id)


def get_public_form(db: Session, slug: str) -> Form:
    """Fetch an active form by slug for public display, else 404."""
    form = db.scalar(
        select(Form)
        .where(Form.slug == slug, Form.status == FormStatus.active)
        .options(selectinload(Form.questions))
    )
    if form is None:
        raise NotFoundError("Form not found")
    return form
