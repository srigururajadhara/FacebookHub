"""Database engine and session management."""

import os
from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.models.base import Base


def _get_database_url() -> str:
    """Resolve DATABASE_URL from app.config if available, else the environment."""
    try:
        from app.config import settings

        url = getattr(settings, "DATABASE_URL", None)
        if url:
            return str(url)
    except ImportError:
        pass
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL is not configured")
    return url


DATABASE_URL: str = _get_database_url()

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

__all__ = ["Base", "DATABASE_URL", "SessionLocal", "engine", "get_db"]


def get_db() -> Generator[Session, None, None]:
    """Yield a database session and close it afterwards."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
