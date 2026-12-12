"""Shared fixtures: real Postgres test DB, fake env, mocked OpenAI. Never reads backend/.env."""

import json
import os
from collections.abc import Generator
from pathlib import Path
from typing import Any
from unittest.mock import MagicMock

TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL", "postgresql://postgres:test@localhost:55433/test"
)

# Fake settings, forced (not setdefault) so a developer's real env / .env values never apply.
# Every Settings field is set, so values from backend/.env are always overridden.
os.environ.update(
    {
        "DATABASE_URL": TEST_DATABASE_URL,
        "SECRET_KEY": "test-secret-key-not-real-0123456789abcdef",
        "ALGORITHM": "HS256",
        "ACCESS_TOKEN_EXPIRE_MINUTES": "30",
        "REFRESH_TOKEN_EXPIRE_DAYS": "7",
        "GOOGLE_CLIENT_ID": "",
        "GOOGLE_CLIENT_SECRET": "",
        "OPENAI_API_KEY": "sk-fake-test-key",
        "OPENAI_MODEL": "gpt-test",
        "FRONTEND_URL": "http://localhost:5173",
        "APP_NAME": "FeedbackHub",
    }
)

import pytest  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import text  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from alembic import command  # noqa: E402
from app.auth.jwt import create_access_token, hash_password  # noqa: E402
from app.database import SessionLocal, engine, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import (  # noqa: E402
    Answer,
    Form,
    FormStatus,
    Question,
    QuestionType,
    Response,
    User,
)
from app.rate_limit import limiter  # noqa: E402

BACKEND_DIR = Path(__file__).resolve().parent.parent
PASSWORD = "password123"


@pytest.fixture(scope="session", autouse=True)
def _schema() -> Generator[None, None, None]:
    """Create a fresh schema via alembic upgrade head on the (test) database."""
    assert "test" in engine.url.database.lower(), "Refusing to run against a non-test database"
    with engine.begin() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    command.upgrade(cfg, "head")
    yield
    engine.dispose()


@pytest.fixture(autouse=True)
def _clean_state() -> Generator[None, None, None]:
    """Empty all tables and reset the in-memory rate limiter around every test."""
    limiter.reset()
    yield
    with engine.begin() as conn:
        conn.execute(
            text(
                "TRUNCATE sentiment_results, answers, responses, questions, forms, "
                "refresh_tokens, users RESTART IDENTITY CASCADE"
            )
        )
    limiter.reset()


@pytest.fixture(autouse=True)
def mock_openai(monkeypatch: pytest.MonkeyPatch) -> MagicMock:
    """Patch the OpenAI call (no network ever). Default: positive sentiment JSON."""
    mock = MagicMock(
        return_value=json.dumps({"label": "positive", "score": 0.8, "summary": "Happy customer"})
    )
    monkeypatch.setattr("app.services.sentiment._call_openai", mock)
    return mock


@pytest.fixture
def db() -> Generator[Session, None, None]:
    session = SessionLocal()
    yield session
    session.close()


@pytest.fixture
def client(db: Session) -> Generator[TestClient, None, None]:
    def _get_db() -> Generator[Session, None, None]:
        yield db

    app.dependency_overrides[get_db] = _get_db
    from app.dependencies import get_db as dep_get_db

    app.dependency_overrides[dep_get_db] = _get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def make_user(db: Session, email: str, password: str = PASSWORD, **kw: Any) -> User:
    user = User(email=email, hashed_password=hash_password(password), full_name="Test", **kw)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def headers_for(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


@pytest.fixture
def user_a(db: Session) -> User:
    return make_user(db, "a@example.com")


@pytest.fixture
def user_b(db: Session) -> User:
    return make_user(db, "b@example.com")


@pytest.fixture
def auth_a(user_a: User) -> dict[str, str]:
    return headers_for(user_a)


@pytest.fixture
def auth_b(user_b: User) -> dict[str, str]:
    return headers_for(user_b)


def make_form(
    db: Session,
    user: User,
    *,
    status: FormStatus = FormStatus.active,
    slug: str | None = None,
    title: str = "Survey",
) -> Form:
    """Form with rating(req), text, multiple_choice, yes_no questions."""
    form = Form(user_id=user.id, title=title, slug=slug or f"slug-{user.id}-{title}", status=status)
    form.questions = [
        Question(text="Rate us", type=QuestionType.rating, required=True, position=0),
        Question(text="Comments", type=QuestionType.text, required=False, position=1),
        Question(
            text="Pick",
            type=QuestionType.multiple_choice,
            options=["Red", "Blue"],
            required=False,
            position=2,
        ),
        Question(text="Recommend?", type=QuestionType.yes_no, required=False, position=3),
    ]
    db.add(form)
    db.commit()
    db.refresh(form)
    return form


def add_response(
    db: Session,
    form: Form,
    rating: int | None = 5,
    text_value: str | None = None,
    submitted_at: Any = None,
) -> Response:
    resp = Response(form_id=form.id, overall_rating=rating)
    if submitted_at is not None:
        resp.submitted_at = submitted_at
    if text_value:
        tq = next(q for q in form.questions if q.type == QuestionType.text)
        resp.answers = [Answer(question_id=tq.id, value=text_value)]
    db.add(resp)
    db.commit()
    db.refresh(resp)
    return resp


@pytest.fixture
def active_form(db: Session, user_a: User) -> Form:
    return make_form(db, user_a)
