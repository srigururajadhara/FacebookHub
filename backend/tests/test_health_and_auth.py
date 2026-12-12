"""Health and auth endpoint tests."""

from fastapi.testclient import TestClient

from tests.conftest import PASSWORD, headers_for, make_user

REG = {"email": "new@example.com", "password": PASSWORD, "full_name": "New User"}


def test_health(client: TestClient) -> None:
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "healthy"}


def test_register_success(client: TestClient) -> None:
    r = client.post("/auth/register", json=REG)
    assert r.status_code == 201
    body = r.json()
    assert body["user"]["email"] == "new@example.com"
    assert body["access_token"] and body["refresh_token"]
    assert "password" not in str(body["user"]).lower()


def test_register_email_case_insensitive_duplicate(client: TestClient) -> None:
    assert client.post("/auth/register", json=REG).status_code == 201
    r = client.post("/auth/register", json={**REG, "email": "NEW@example.com"})
    assert r.status_code == 409


def test_register_weak_passwords(client: TestClient) -> None:
    for pw in ["short1", "allletters", "12345678"]:
        r = client.post("/auth/register", json={**REG, "password": pw})
        assert r.status_code == 422, pw


def test_register_invalid_email(client: TestClient) -> None:
    assert client.post("/auth/register", json={**REG, "email": "nope"}).status_code == 422


def test_register_rate_limited(client: TestClient) -> None:
    codes = [
        client.post("/auth/register", json={**REG, "email": f"u{i}@example.com"}).status_code
        for i in range(7)
    ]
    assert codes[:5] == [201] * 5
    assert 429 in codes[5:]


def test_login_success_and_me(client: TestClient) -> None:
    client.post("/auth/register", json=REG)
    r = client.post("/auth/login", json={"email": REG["email"], "password": PASSWORD})
    assert r.status_code == 200
    token = r.json()["access_token"]
    me = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == REG["email"]


def test_login_bad_credentials(client: TestClient, db) -> None:  # type: ignore[no-untyped-def]
    make_user(db, "x@example.com")
    wrong = client.post("/auth/login", json={"email": "x@example.com", "password": "wrongpass1"})
    unknown = client.post("/auth/login", json={"email": "no@example.com", "password": PASSWORD})
    assert wrong.status_code == 401
    assert unknown.status_code == 401
    assert wrong.json()["detail"] == unknown.json()["detail"]


def test_login_inactive_user(client: TestClient, db) -> None:  # type: ignore[no-untyped-def]
    make_user(db, "off@example.com", is_active=False)
    r = client.post("/auth/login", json={"email": "off@example.com", "password": PASSWORD})
    assert r.status_code == 401


def test_login_oauth_only_user_rejected(client: TestClient, db) -> None:  # type: ignore[no-untyped-def]
    from app.models import User

    db.add(User(email="g@example.com", hashed_password=None, oauth_provider="google"))
    db.commit()
    r = client.post("/auth/login", json={"email": "g@example.com", "password": PASSWORD})
    assert r.status_code == 401


def test_me_requires_auth(client: TestClient) -> None:
    assert client.get("/auth/me").status_code == 401
    assert client.get("/auth/me", headers={"Authorization": "Bearer garbage"}).status_code == 401


def test_refresh_token_not_accepted_as_access(client: TestClient) -> None:
    tokens = client.post("/auth/register", json=REG).json()
    r = client.get("/auth/me", headers={"Authorization": f"Bearer {tokens['refresh_token']}"})
    assert r.status_code == 401


def test_access_token_not_accepted_as_refresh(client: TestClient) -> None:
    tokens = client.post("/auth/register", json=REG).json()
    r = client.post("/auth/refresh", json={"refresh_token": tokens["access_token"]})
    assert r.status_code == 401


def test_refresh_rotation_and_replay(client: TestClient) -> None:
    tokens = client.post("/auth/register", json=REG).json()
    r1 = client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert r1.status_code == 200
    new = r1.json()
    assert new["refresh_token"] != tokens["refresh_token"]
    # Replay of the old (revoked) token is rejected
    replay = client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert replay.status_code == 401
    # New token still works
    r2 = client.post("/auth/refresh", json={"refresh_token": new["refresh_token"]})
    assert r2.status_code == 200


def test_refresh_garbage(client: TestClient) -> None:
    assert client.post("/auth/refresh", json={"refresh_token": "x.y.z"}).status_code == 401


def test_refresh_expired_in_db(client: TestClient, db) -> None:  # type: ignore[no-untyped-def]
    from datetime import UTC, datetime, timedelta

    from app.models import RefreshToken

    tokens = client.post("/auth/register", json=REG).json()
    rt = db.query(RefreshToken).one()
    rt.expires_at = datetime.now(UTC) - timedelta(minutes=1)
    db.commit()
    assert (
        client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]}).status_code
        == 401
    )


def test_refresh_inactive_user(client: TestClient, db) -> None:  # type: ignore[no-untyped-def]
    from app.models import User

    tokens = client.post("/auth/register", json=REG).json()
    db.query(User).update({"is_active": False})
    db.commit()
    assert (
        client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]}).status_code
        == 401
    )


def test_logout_revokes_refresh(client: TestClient) -> None:
    tokens = client.post("/auth/register", json=REG).json()
    h = {"Authorization": f"Bearer {tokens['access_token']}"}
    r = client.post("/auth/logout", json={"refresh_token": tokens["refresh_token"]}, headers=h)
    assert r.status_code == 204
    again = client.post("/auth/logout", json={"refresh_token": tokens["refresh_token"]}, headers=h)
    assert again.status_code == 204  # idempotent
    assert (
        client.post("/auth/refresh", json={"refresh_token": tokens["refresh_token"]}).status_code
        == 401
    )


def test_logout_requires_auth(client: TestClient) -> None:
    assert client.post("/auth/logout", json={"refresh_token": "x"}).status_code == 401


def test_logout_cannot_revoke_other_users_token(client: TestClient, user_a, auth_a) -> None:  # type: ignore[no-untyped-def]
    other = client.post("/auth/register", json=REG).json()
    client.post("/auth/logout", json={"refresh_token": other["refresh_token"]}, headers=auth_a)
    assert (
        client.post("/auth/refresh", json={"refresh_token": other["refresh_token"]}).status_code
        == 200
    )


def test_update_me(client: TestClient, user_a, auth_a) -> None:  # type: ignore[no-untyped-def]
    r = client.put("/auth/me", json={"full_name": "Renamed"}, headers=auth_a)
    assert r.status_code == 200
    assert r.json()["full_name"] == "Renamed"
    r = client.put("/auth/me", json={"full_name": None}, headers=auth_a)
    assert r.json()["full_name"] is None


def test_update_me_password(client: TestClient, user_a, auth_a) -> None:  # type: ignore[no-untyped-def]
    assert client.put("/auth/me", json={"password": "weak"}, headers=auth_a).status_code == 422
    assert (
        client.put("/auth/me", json={"password": "alllettersx"}, headers=auth_a).status_code == 422
    )
    assert (
        client.put("/auth/me", json={"password": "newpass123"}, headers=auth_a).status_code == 200
    )
    ok = client.post("/auth/login", json={"email": user_a.email, "password": "newpass123"})
    assert ok.status_code == 200
    old = client.post("/auth/login", json={"email": user_a.email, "password": PASSWORD})
    assert old.status_code == 401


def test_google_not_configured(client: TestClient) -> None:
    r = client.get("/auth/google", follow_redirects=False)
    assert r.status_code == 400
    assert client.get("/auth/google/callback", follow_redirects=False).status_code == 400


def test_headers_for_helper_token_valid(client: TestClient, user_a) -> None:  # type: ignore[no-untyped-def]
    assert client.get("/auth/me", headers=headers_for(user_a)).status_code == 200


def test_jwt_helpers() -> None:
    from app.auth.jwt import hash_token, verify_password

    assert hash_token("a") == hash_token("a") != hash_token("b")
    assert verify_password("x", "not-a-bcrypt-hash") is False
