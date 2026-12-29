"""TOTP helpers and encryption for authenticator-app secrets."""

import base64
import hashlib
import hmac
import secrets
import struct
import time
from urllib.parse import quote

from cryptography.fernet import Fernet, InvalidToken

from app.database.database import settings


def _fernet() -> Fernet:
    if len(settings.JWT_SECRET_KEY) < 32:
        raise RuntimeError("JWT_SECRET_KEY must contain at least 32 characters")
    key = hashlib.sha256(
        ("developer-productivity-two-factor:" + settings.JWT_SECRET_KEY).encode("utf-8")
    ).digest()
    return Fernet(base64.urlsafe_b64encode(key))


def encrypt_totp_secret(secret: str) -> str:
    return _fernet().encrypt(secret.encode("ascii")).decode("ascii")


def decrypt_totp_secret(encrypted_secret: str) -> str:
    try:
        return _fernet().decrypt(encrypted_secret.encode("ascii")).decode("ascii")
    except (InvalidToken, UnicodeDecodeError) as error:
        raise ValueError("Stored authenticator secret could not be decrypted") from error


def generate_totp_secret() -> str:
    return base64.b32encode(secrets.token_bytes(20)).decode("ascii").rstrip("=")


def provisioning_uri(secret: str, email: str) -> str:
    issuer = "Developer Productivity Tool"
    label = quote(f"{issuer}:{email}", safe="")
    return (
        f"otpauth://totp/{label}?secret={secret}&issuer={quote(issuer)}"
        "&algorithm=SHA1&digits=6&period=30"
    )


def _totp_at(secret: str, timestamp: int) -> str:
    padded = secret + "=" * ((8 - len(secret) % 8) % 8)
    key = base64.b32decode(padded, casefold=True)
    counter = timestamp // 30
    digest = hmac.new(key, struct.pack(">Q", counter), hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    number = struct.unpack(">I", digest[offset : offset + 4])[0] & 0x7FFFFFFF
    return f"{number % 1_000_000:06d}"


def verify_totp(secret: str, submitted_code: str, now: int | None = None) -> bool:
    if len(submitted_code) != 6 or not submitted_code.isdigit():
        return False
    timestamp = int(time.time()) if now is None else now
    return any(
        hmac.compare_digest(_totp_at(secret, timestamp + (step * 30)), submitted_code)
        for step in (-1, 0, 1)
    )
