"""Analytics overview/trends numbers and scoping."""

from datetime import UTC, date, datetime, timedelta

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import Form, SentimentResult, User
from tests.conftest import add_response, make_form


def at(day: str, hour: int = 12) -> datetime:
    y, m, d = (int(x) for x in day.split("-"))
    return datetime(y, m, d, hour, tzinfo=UTC)


def test_requires_auth(client: TestClient) -> None:
    assert client.get("/api/v1/analytics/overview").status_code == 401
    assert client.get("/api/v1/analytics/trends").status_code == 401


def test_overview_empty(client: TestClient, auth_a: dict[str, str]) -> None:
    body = client.get("/api/v1/analytics/overview", headers=auth_a).json()
    assert body["total_responses"] == 0
    assert body["average_rating"] is None
    assert body["recent_feedback"] == []
    assert body["sentiment"]["positive"] == {"count": 0, "percentage": 0.0}


def test_overview_numbers(
    client: TestClient, db: Session, active_form: Form, auth_a: dict[str, str]
) -> None:
    r1 = add_response(db, active_form, rating=5, text_value="great", submitted_at=at("2024-05-01"))
    r2 = add_response(db, active_form, rating=4, submitted_at=at("2024-05-02"))
    r3 = add_response(db, active_form, rating=1, submitted_at=at("2024-05-03"))
    add_response(db, active_form, rating=None, submitted_at=at("2024-05-04"))
    db.add_all(
        [
            SentimentResult(response_id=r1.id, label="positive", score=1, summary="Loved it"),
            SentimentResult(response_id=r2.id, label="neutral", score=0),
            SentimentResult(response_id=r3.id, label="negative", score=-1),
        ]
    )
    db.commit()
    body = client.get("/api/v1/analytics/overview", headers=auth_a).json()
    assert body["total_responses"] == 4
    assert body["average_rating"] == 3.33  # (5+4+1)/3, null excluded
    s = body["sentiment"]
    assert s["positive"] == {"count": 1, "percentage": 25.0}
    assert s["neutral"]["count"] == 1 and s["negative"]["count"] == 1
    assert s["unanalyzed"] == {"count": 1, "percentage": 25.0}
    recent = body["recent_feedback"]
    assert [x["id"] for x in recent] == [
        x for x in sorted((r1.id, r2.id, r3.id, r3.id + 1), reverse=True)
    ]
    by_id = {x["id"]: x for x in recent}
    assert by_id[r1.id]["summary_or_text_snippet"] == "Loved it"  # summary preferred
    assert by_id[r1.id]["sentiment_label"] == "positive"
    assert by_id[r1.id]["form_title"] == active_form.title
    assert by_id[r3.id + 1]["sentiment_label"] is None


def test_overview_snippet_fallback_and_truncation(
    client: TestClient, db: Session, active_form: Form, auth_a: dict[str, str]
) -> None:
    add_response(db, active_form, text_value="x" * 300)
    snip = client.get("/api/v1/analytics/overview", headers=auth_a).json()["recent_feedback"][0][
        "summary_or_text_snippet"
    ]
    assert len(snip) == 140 and snip.endswith("…")


def test_overview_recent_limited_to_10(
    client: TestClient, db: Session, active_form: Form, auth_a: dict[str, str]
) -> None:
    for _ in range(12):
        add_response(db, active_form)
    body = client.get("/api/v1/analytics/overview", headers=auth_a).json()
    assert body["total_responses"] == 12
    assert len(body["recent_feedback"]) == 10


def test_overview_scoped_to_user_and_form(
    client: TestClient,
    db: Session,
    user_a: User,
    user_b: User,
    active_form: Form,
    auth_a: dict[str, str],
    auth_b: dict[str, str],
) -> None:
    second = make_form(db, user_a, slug="second", title="Second")
    other = make_form(db, user_b, slug="bform", title="B form")
    add_response(db, active_form, rating=5)
    add_response(db, second, rating=1)
    add_response(db, other, rating=3)
    url = "/api/v1/analytics/overview"
    assert client.get(url, headers=auth_a).json()["total_responses"] == 2
    assert client.get(url, headers=auth_b).json()["total_responses"] == 1
    one = client.get(f"{url}?form_id={active_form.id}", headers=auth_a).json()
    assert one["total_responses"] == 1 and one["average_rating"] == 5.0
    # other user's form is a 404, not data
    assert client.get(f"{url}?form_id={other.id}", headers=auth_a).status_code == 404
    assert client.get(f"{url}?form_id=0", headers=auth_a).status_code == 422


def test_overview_date_filters(
    client: TestClient, db: Session, active_form: Form, auth_a: dict[str, str]
) -> None:
    add_response(db, active_form, submitted_at=at("2024-01-01"))
    add_response(db, active_form, submitted_at=at("2024-01-31", 23))
    add_response(db, active_form, submitted_at=at("2024-02-01", 0))
    url = "/api/v1/analytics/overview"
    assert client.get(f"{url}?date_to=2024-01-31", headers=auth_a).json()["total_responses"] == 2
    assert client.get(f"{url}?date_from=2024-02-01", headers=auth_a).json()["total_responses"] == 1
    assert client.get(f"{url}?date_from=2024-02-02", headers=auth_a).json()["total_responses"] == 0
    assert (
        client.get(f"{url}?date_from=2024-03-01&date_to=2024-01-01", headers=auth_a).status_code
        == 400
    )


def test_trends_day_zero_filled(
    client: TestClient, db: Session, active_form: Form, auth_a: dict[str, str]
) -> None:
    add_response(db, active_form, submitted_at=at("2024-05-01"))
    add_response(db, active_form, submitted_at=at("2024-05-01", 20))
    add_response(db, active_form, submitted_at=at("2024-05-03"))
    r = client.get(
        "/api/v1/analytics/trends?date_from=2024-05-01&date_to=2024-05-04", headers=auth_a
    )
    assert r.status_code == 200
    assert r.json() == [
        {"date": "2024-05-01", "count": 2},
        {"date": "2024-05-02", "count": 0},
        {"date": "2024-05-03", "count": 1},
        {"date": "2024-05-04", "count": 0},
    ]


def test_trends_no_range_uses_data_span(
    client: TestClient, db: Session, active_form: Form, auth_a: dict[str, str]
) -> None:
    assert client.get("/api/v1/analytics/trends", headers=auth_a).json() == []
    add_response(db, active_form, submitted_at=at("2024-05-01"))
    add_response(db, active_form, submitted_at=at("2024-05-03"))
    pts = client.get("/api/v1/analytics/trends", headers=auth_a).json()
    assert [p["count"] for p in pts] == [1, 0, 1]


def test_trends_from_only_extends_to_today(
    client: TestClient, db: Session, active_form: Form, auth_a: dict[str, str]
) -> None:
    start = datetime.now(UTC).date() - timedelta(days=2)
    add_response(db, active_form)
    pts = client.get(f"/api/v1/analytics/trends?date_from={start}", headers=auth_a).json()
    assert len(pts) == 3
    assert pts[-1]["count"] == 1


def test_trends_week(
    client: TestClient, db: Session, active_form: Form, auth_a: dict[str, str]
) -> None:
    # 2024-05-01 is a Wednesday; ISO week starts Monday 2024-04-29
    add_response(db, active_form, submitted_at=at("2024-05-01"))
    add_response(db, active_form, submitted_at=at("2024-05-05"))  # Sunday, same week
    add_response(db, active_form, submitted_at=at("2024-05-08"))
    r = client.get(
        "/api/v1/analytics/trends?interval=week&date_from=2024-05-01&date_to=2024-05-14",
        headers=auth_a,
    )
    assert r.json() == [
        {"date": "2024-04-29", "count": 2},
        {"date": "2024-05-06", "count": 1},
        {"date": "2024-05-13", "count": 0},
    ]


def test_trends_scoping_and_validation(
    client: TestClient,
    db: Session,
    user_b: User,
    active_form: Form,
    auth_a: dict[str, str],
    auth_b: dict[str, str],
) -> None:
    other = make_form(db, user_b, slug="bb", title="bb")
    add_response(db, active_form, submitted_at=at("2024-05-01"))
    add_response(db, other, submitted_at=at("2024-05-01"))
    url = "/api/v1/analytics/trends?date_from=2024-05-01&date_to=2024-05-01"
    assert client.get(url, headers=auth_a).json() == [{"date": "2024-05-01", "count": 1}]
    assert client.get(f"{url}&form_id={other.id}", headers=auth_a).status_code == 404
    assert client.get(f"{url}&form_id={active_form.id}", headers=auth_b).status_code == 404
    assert client.get("/api/v1/analytics/trends?interval=month", headers=auth_a).status_code == 422
    big = "/api/v1/analytics/trends?date_from=2000-01-01&date_to=2024-01-01"
    assert client.get(big, headers=auth_a).status_code == 400
    inverted = "/api/v1/analytics/trends?date_from=2024-02-01&date_to=2024-01-01"
    assert client.get(inverted, headers=auth_a).status_code == 400
    assert date(2024, 5, 1)  # keep import used
