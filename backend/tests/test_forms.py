"""Forms CRUD, ownership isolation, QR and public form tests."""

from typing import Any

from fastapi.testclient import TestClient

from app.models import FormStatus
from tests.conftest import make_form

QUESTIONS: list[dict[str, Any]] = [
    {"text": "Rate us", "type": "rating", "required": True},
    {"text": "Why?", "type": "text"},
    {"text": "Pick", "type": "multiple_choice", "options": ["A", "B"]},
]


def create(client: TestClient, headers: dict[str, str], **over: Any) -> dict[str, Any]:
    body = {"title": "My form", "status": "active", "questions": QUESTIONS, **over}
    r = client.post("/api/v1/forms", json=body, headers=headers)
    assert r.status_code == 201, r.text
    data: dict[str, Any] = r.json()
    return data


def test_requires_auth(client: TestClient) -> None:
    assert client.get("/api/v1/forms").status_code == 401
    assert client.post("/api/v1/forms", json={"title": "x"}).status_code == 401


def test_create_and_get(client: TestClient, auth_a: dict[str, str]) -> None:
    form = create(client, auth_a, description="d")
    assert form["slug"]
    assert [q["position"] for q in form["questions"]] == [0, 1, 2]
    assert form["questions"][2]["options"] == ["A", "B"]
    got = client.get(f"/api/v1/forms/{form['id']}", headers=auth_a)
    assert got.status_code == 200
    assert got.json()["title"] == "My form"


def test_create_defaults_to_draft(client: TestClient, auth_a: dict[str, str]) -> None:
    r = client.post("/api/v1/forms", json={"title": "  t  "}, headers=auth_a)
    assert r.status_code == 201
    assert r.json()["status"] == "draft"
    assert r.json()["title"] == "t"


def test_create_validation(client: TestClient, auth_a: dict[str, str]) -> None:
    bad_bodies: list[dict[str, Any]] = [
        {"title": ""},
        {"title": "   "},
        {
            "title": "t",
            "questions": [{"text": "q", "type": "multiple_choice", "options": ["only"]}],
        },
        {
            "title": "t",
            "questions": [{"text": "q", "type": "multiple_choice", "options": ["a", "A"]}],
        },
        {"title": "t", "questions": [{"text": "q", "type": "text", "options": ["a"]}]},
        {"title": "t", "questions": [{"text": "q", "type": "bogus"}]},
        {"title": "t", "questions": [{"text": " ", "type": "text"}]},
        {"title": "t", "questions": [{"text": "q", "type": "text"}] * 51},
    ]
    for body in bad_bodies:
        assert client.post("/api/v1/forms", json=body, headers=auth_a).status_code == 422, body


def test_list_counts_and_isolation(
    client: TestClient, auth_a: dict[str, str], auth_b: dict[str, str]
) -> None:
    create(client, auth_a, title="A1")
    create(client, auth_a, title="A2")
    create(client, auth_b, title="B1")
    a = client.get("/api/v1/forms", headers=auth_a).json()
    assert [f["title"] for f in a] == ["A2", "A1"]
    assert a[0]["question_count"] == 3
    assert a[0]["response_count"] == 0
    assert len(client.get("/api/v1/forms", headers=auth_b).json()) == 1


def test_other_user_gets_404(
    client: TestClient, auth_a: dict[str, str], auth_b: dict[str, str]
) -> None:
    fid = create(client, auth_a)["id"]
    assert client.get(f"/api/v1/forms/{fid}", headers=auth_b).status_code == 404
    assert (
        client.put(f"/api/v1/forms/{fid}", json={"title": "x"}, headers=auth_b).status_code == 404
    )
    assert client.delete(f"/api/v1/forms/{fid}", headers=auth_b).status_code == 404
    assert client.get(f"/api/v1/forms/{fid}/qr", headers=auth_b).status_code == 404
    assert client.get(f"/api/v1/forms/{fid}/responses", headers=auth_b).status_code == 404
    # still intact for the owner
    assert client.get(f"/api/v1/forms/{fid}", headers=auth_a).status_code == 200


def test_get_missing_form(client: TestClient, auth_a: dict[str, str]) -> None:
    assert client.get("/api/v1/forms/9999", headers=auth_a).status_code == 404


def test_update_form_and_questions(client: TestClient, auth_a: dict[str, str]) -> None:
    form = create(client, auth_a)
    q = form["questions"]
    body = {
        "title": "Renamed",
        "description": None,
        "status": "closed",
        "questions": [
            {"id": q[1]["id"], "text": "Why edited?", "type": "text", "position": 0},
            {"text": "New one", "type": "yes_no", "position": 1},
        ],
    }
    r = client.put(f"/api/v1/forms/{form['id']}", json=body, headers=auth_a)
    assert r.status_code == 200, r.text
    out = r.json()
    assert out["title"] == "Renamed"
    assert out["status"] == "closed"
    assert [x["text"] for x in out["questions"]] == ["Why edited?", "New one"]
    assert out["questions"][0]["id"] == q[1]["id"]  # updated in place
    ids = {x["id"] for x in out["questions"]}
    assert q[0]["id"] not in ids  # removed


def test_update_partial_keeps_questions(client: TestClient, auth_a: dict[str, str]) -> None:
    form = create(client, auth_a)
    r = client.put(f"/api/v1/forms/{form['id']}", json={"title": "Only title"}, headers=auth_a)
    assert r.status_code == 200
    assert len(r.json()["questions"]) == 3


def test_update_foreign_question_id_404(
    client: TestClient, auth_a: dict[str, str], auth_b: dict[str, str]
) -> None:
    fa = create(client, auth_a)
    fb = create(client, auth_b)
    body = {"questions": [{"id": fa["questions"][0]["id"], "text": "hijack", "type": "text"}]}
    assert client.put(f"/api/v1/forms/{fb['id']}", json=body, headers=auth_b).status_code == 404


def test_delete_form(client: TestClient, auth_a: dict[str, str]) -> None:
    fid = create(client, auth_a)["id"]
    assert client.delete(f"/api/v1/forms/{fid}", headers=auth_a).status_code == 204
    assert client.get(f"/api/v1/forms/{fid}", headers=auth_a).status_code == 404


def test_qr_png_and_svg(client: TestClient, auth_a: dict[str, str]) -> None:
    fid = create(client, auth_a)["id"]
    png = client.get(f"/api/v1/forms/{fid}/qr", headers=auth_a)
    assert png.status_code == 200
    assert png.headers["content-type"] == "image/png"
    assert png.content.startswith(b"\x89PNG")
    svg = client.get(f"/api/v1/forms/{fid}/qr?format=svg", headers=auth_a)
    assert svg.status_code == 200
    assert svg.headers["content-type"] == "image/svg+xml"
    assert b"<svg" in svg.content
    assert client.get(f"/api/v1/forms/{fid}/qr?format=gif", headers=auth_a).status_code == 422


def test_public_form_only_when_active(client: TestClient, db, user_a) -> None:  # type: ignore[no-untyped-def]
    active = make_form(db, user_a, status=FormStatus.active, slug="act", title="A")
    make_form(db, user_a, status=FormStatus.draft, slug="drf", title="D")
    make_form(db, user_a, status=FormStatus.closed, slug="cls", title="C")
    r = client.get("/api/v1/public/forms/act")
    assert r.status_code == 200
    body = r.json()
    assert body["id"] == active.id
    assert len(body["questions"]) == 4
    assert "user_id" not in body and "status" not in body
    assert client.get("/api/v1/public/forms/drf").status_code == 404
    assert client.get("/api/v1/public/forms/cls").status_code == 404
    assert client.get("/api/v1/public/forms/nope").status_code == 404


def test_qr_base_url_is_validated() -> None:
    """The QR origin comes from the caller only if it is a plain http(s) origin."""
    from app.config import settings
    from app.routers.forms import _public_base_url

    fallback = settings.FRONTEND_URL.rstrip("/")
    assert _public_base_url("https://abc.example.com") == "https://abc.example.com"
    assert _public_base_url("http://10.0.0.5:8080/") == "http://10.0.0.5:8080"
    assert _public_base_url(None) == fallback
    assert _public_base_url("javascript:alert(1)") == fallback
    assert _public_base_url("https://evil.example.com/path/x") == fallback
    assert _public_base_url("not a url") == fallback
