from datetime import datetime, timedelta, timezone
import hashlib
import secrets

from jose import JWTError, jwt
from pwdlib import PasswordHash

from app.database.database import settings


_password_hash = PasswordHash.recommended()
_DUMMY_PASSWORD_HASH = _password_hash.hash("timing-only-dummy-password")
JWT_ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    return _password_hash.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    return _password_hash.verify(password, hashed_password)


def verify_dummy_password(password: str) -> None:
    """Perform password-hash work when the submitted email is unknown."""
    _password_hash.verify(password, _DUMMY_PASSWORD_HASH)


def create_access_token(user_id: int, auth_version: int) -> str:
    if len(settings.JWT_SECRET_KEY) < 32:
        raise RuntimeError("JWT_SECRET_KEY must contain at least 32 characters")

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode(
        {
            "sub": str(user_id),
            "ver": auth_version,
            "iat": now,
            "exp": expires_at,
            "type": "access",
        },
        settings.JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM,
    )


def create_two_factor_challenge(user_id: int, auth_version: int) -> str:
    if len(settings.JWT_SECRET_KEY) < 32:
        raise RuntimeError("JWT_SECRET_KEY must contain at least 32 characters")
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {
            "sub": str(user_id),
            "ver": auth_version,
            "iat": now,
            "exp": now + timedelta(minutes=5),
            "type": "two_factor_challenge",
            "jti": secrets.token_urlsafe(16),
        },
        settings.JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM,
    )


def decode_access_token(token: str) -> dict:
    if len(settings.JWT_SECRET_KEY) < 32:
        raise RuntimeError("JWT_SECRET_KEY must contain at least 32 characters")
    return jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])


def create_password_reset_token() -> str:
    return secrets.token_urlsafe(32)


def hash_reset_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def reset_token_expiry() -> datetime:
    return datetime.now(timezone.utc) + timedelta(
        minutes=settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES
    )


def safe_decode_access_token(token: str) -> dict | None:
    try:
        payload = decode_access_token(token)
    except (JWTError, ValueError):
        return None
    if payload.get("type") != "access":
        return None
    return payload


def safe_decode_two_factor_challenge(token: str) -> dict | None:
    try:
        payload = decode_access_token(token)
    except (JWTError, ValueError):
        return None
    if payload.get("type") != "two_factor_challenge":
        return None
    return payload
