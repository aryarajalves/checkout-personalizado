from app.core.config import settings
from app.core.security import create_access_token, decode_access_token


def test_create_access_token_without_expiration_when_zero(monkeypatch):
    monkeypatch.setattr(settings, "ACCESS_TOKEN_EXPIRE_MINUTES", 0)
    token = create_access_token(data={"sub": "1", "role": "superadmin"})
    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == "1"
    assert "exp" not in payload


def test_create_access_token_with_expiration_when_positive(monkeypatch):
    monkeypatch.setattr(settings, "ACCESS_TOKEN_EXPIRE_MINUTES", 60)
    token = create_access_token(data={"sub": "1", "role": "superadmin"})
    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == "1"
    assert "exp" in payload
