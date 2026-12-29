import secrets

from pydantic import BaseModel
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token

from datetime import datetime, timezone
from datetime import timedelta
import hashlib
import logging
import smtplib

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db, settings
from app.models.user import User
from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    MessageResponse,
    ProfileUpdate,
    PasswordResetConfirm,
    PasswordResetRequest,
    RegisterRequest,
    TokenResponse,
    TwoFactorCodeRequest,
    TwoFactorLoginRequest,
    TwoFactorSetupResponse,
    TwoFactorStatusResponse,
    UserRead,
)
from app.services.email import send_password_reset_email
from app.services.security import (
    create_access_token,
    create_password_reset_token,
    create_two_factor_challenge,
    hash_password,
    hash_reset_token,
    reset_token_expiry,
    safe_decode_two_factor_challenge,
    verify_password,
    verify_dummy_password,
)
from app.services.two_factor import (
    decrypt_totp_secret,
    encrypt_totp_secret,
    generate_totp_secret,
    provisioning_uri,
    verify_totp,
)


logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/auth", tags=["authentication"])
MAX_PROFILE_PHOTO_SIZE = 5 * 1024 * 1024
ALLOWED_PROFILE_PHOTO_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}
TWO_FACTOR_MAX_ATTEMPTS = 5
TWO_FACTOR_LOCK_MINUTES = 15


def _create_login_response(user: User, db: Session) -> LoginResponse:
    if user.two_factor_enabled:
        if not user.two_factor_secret_encrypted:
            raise HTTPException(status_code=503, detail="Two-step authentication needs to be reset")
        challenge = create_two_factor_challenge(user.id, user.auth_version)
        user.two_factor_challenge_hash = hashlib.sha256(challenge.encode("utf-8")).hexdigest()
        user.two_factor_challenge_expires_at = datetime.now(timezone.utc) + timedelta(minutes=5)
        db.commit()
        return LoginResponse(mfa_required=True, challenge_token=challenge)

    user.login_count += 1
    user.last_login_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(user)
    return LoginResponse(
        access_token=create_access_token(user.id, user.auth_version),
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=user,
    )


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = str(payload.email).lower()
    if db.scalar(select(User).where(User.email == email)) is not None:
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    user = User(
        full_name=payload.full_name,
        email=email,
        hashed_password=hash_password(payload.password.get_secret_value()),
        # Public registration can never grant admin or team-leader privileges.
        role="developer",
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="An account with this email already exists"
        )
    db.refresh(user)
    return user


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = str(payload.email).lower()
    user = db.scalar(select(User).where(User.email == email))
    password = payload.password.get_secret_value()
    if user is None:
        verify_dummy_password(password)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email or password is incorrect",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email or password is incorrect",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(status_code=403, detail="This account is inactive")

    return _create_login_response(user, db)


@router.post("/login/two-factor", response_model=TokenResponse)
def verify_two_factor_login(payload: TwoFactorLoginRequest, db: Session = Depends(get_db)):
    claims = safe_decode_two_factor_challenge(payload.challenge_token)
    if claims is None:
        raise HTTPException(status_code=401, detail="Login challenge is invalid or expired")

    try:
        user_id = int(claims["sub"])
        challenge_version = int(claims["ver"])
    except (KeyError, TypeError, ValueError):
        raise HTTPException(status_code=401, detail="Login challenge is invalid or expired")

    user = db.get(User, user_id)
    now = datetime.now(timezone.utc)
    challenge_hash = hashlib.sha256(payload.challenge_token.encode("utf-8")).hexdigest()
    if (
        user is None
        or not user.is_active
        or not user.two_factor_enabled
        or user.auth_version != challenge_version
        or user.two_factor_challenge_hash != challenge_hash
        or user.two_factor_challenge_expires_at is None
        or user.two_factor_challenge_expires_at <= now
        or not user.two_factor_secret_encrypted
    ):
        raise HTTPException(status_code=401, detail="Login challenge is invalid or expired")

    if user.two_factor_locked_until and user.two_factor_locked_until > now:
        raise HTTPException(status_code=429, detail="Too many incorrect codes. Try again later.")

    secret = decrypt_totp_secret(user.two_factor_secret_encrypted)
    if not verify_totp(secret, payload.code):
        user.two_factor_failed_attempts += 1
        if user.two_factor_failed_attempts >= TWO_FACTOR_MAX_ATTEMPTS:
            user.two_factor_failed_attempts = 0
            user.two_factor_locked_until = now + timedelta(minutes=TWO_FACTOR_LOCK_MINUTES)
        db.commit()
        raise HTTPException(status_code=401, detail="Authentication code is incorrect")

    user.two_factor_failed_attempts = 0
    user.two_factor_locked_until = None
    user.two_factor_challenge_hash = None
    user.two_factor_challenge_expires_at = None
    user.login_count += 1
    user.last_login_at = now
    db.commit()
    db.refresh(user)
    return TokenResponse(
        access_token=create_access_token(user.id, user.auth_version),
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=user,
    )

class GoogleLoginRequest(BaseModel):
    credential: str

@router.post("/google", response_model=LoginResponse)
def google_login(
    payload: GoogleLoginRequest,
    db: Session = Depends(get_db),
):
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=503,
            detail="Google login is not configured",
        )

    # Verify the Google ID token.
    try:
        claims = google_id_token.verify_oauth2_token(
            payload.credential,
            google_requests.Request(),
            settings.GOOGLE_CLIENT_ID,
        )
    except ValueError:
        raise HTTPException(
            status_code=401,
            detail="Invalid Google login token",
        )

    email = claims.get("email", "").lower()
    email_verified = claims.get("email_verified", False)

    if not email or email_verified is not True:
        raise HTTPException(
            status_code=401,
            detail="Google email is not verified",
        )

    # Find an existing account by verified email.
    user = db.scalar(select(User).where(User.email == email))

    # Create a new developer account if necessary.
    if user is None:
        user = User(
            full_name=claims.get("name") or email.split("@")[0],
            email=email,
            hashed_password=hash_password(secrets.token_urlsafe(32)),
            role="developer",
        )
        db.add(user)

        try:
            db.flush()
        except IntegrityError:
            db.rollback()
            user = db.scalar(select(User).where(User.email == email))

            if user is None:
                raise HTTPException(
                    status_code=409,
                    detail="Unable to create Google account",
                )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="This account is inactive",
        )

    db.commit()
    db.refresh(user)
    return _create_login_response(user, db)

@router.post("/logout", response_model=MessageResponse)
def logout(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Invalidate all access tokens issued before this logout.
    current_user.auth_version += 1
    db.commit()
    return MessageResponse(message="Logged out successfully")


@router.get("/me", response_model=UserRead)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.patch("/me", response_model=UserRead)
def update_me(
    payload: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.full_name = payload.full_name
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/me/two-factor", response_model=TwoFactorStatusResponse)
def get_two_factor_status(current_user: User = Depends(get_current_user)):
    return TwoFactorStatusResponse(enabled=current_user.two_factor_enabled)


@router.post("/me/two-factor/setup", response_model=TwoFactorSetupResponse)
def setup_two_factor(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.two_factor_enabled:
        raise HTTPException(status_code=409, detail="Two-step authentication is already enabled")
    secret = generate_totp_secret()
    current_user.two_factor_secret_encrypted = encrypt_totp_secret(secret)
    current_user.two_factor_failed_attempts = 0
    current_user.two_factor_locked_until = None
    db.commit()
    return TwoFactorSetupResponse(
        secret=secret,
        otpauth_uri=provisioning_uri(secret, current_user.email),
    )


@router.post("/me/two-factor/enable", response_model=TwoFactorStatusResponse)
def enable_two_factor(
    payload: TwoFactorCodeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.two_factor_enabled:
        raise HTTPException(status_code=409, detail="Two-step authentication is already enabled")
    if not current_user.two_factor_secret_encrypted:
        raise HTTPException(status_code=409, detail="Start setup before enabling two-step authentication")
    secret = decrypt_totp_secret(current_user.two_factor_secret_encrypted)
    if not verify_totp(secret, payload.code):
        raise HTTPException(status_code=400, detail="Code is incorrect or expired")
    current_user.two_factor_enabled = True
    current_user.two_factor_failed_attempts = 0
    current_user.two_factor_locked_until = None
    db.commit()
    return TwoFactorStatusResponse(enabled=True)


@router.post("/me/two-factor/disable", response_model=TwoFactorStatusResponse)
def disable_two_factor(
    payload: TwoFactorCodeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not current_user.two_factor_enabled or not current_user.two_factor_secret_encrypted:
        raise HTTPException(status_code=409, detail="Two-step authentication is not enabled")
    secret = decrypt_totp_secret(current_user.two_factor_secret_encrypted)
    if not verify_totp(secret, payload.code):
        raise HTTPException(status_code=401, detail="Authentication code is incorrect")
    current_user.two_factor_enabled = False
    current_user.two_factor_secret_encrypted = None
    current_user.two_factor_failed_attempts = 0
    current_user.two_factor_locked_until = None
    current_user.two_factor_challenge_hash = None
    current_user.two_factor_challenge_expires_at = None
    db.commit()
    return TwoFactorStatusResponse(enabled=False)


@router.post("/me/photo", status_code=status.HTTP_204_NO_CONTENT)
async def upload_profile_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_PROFILE_PHOTO_TYPES:
        raise HTTPException(status_code=400, detail="Use a JPEG, PNG, GIF, or WebP image")

    content = await file.read(MAX_PROFILE_PHOTO_SIZE + 1)
    if len(content) > MAX_PROFILE_PHOTO_SIZE:
        raise HTTPException(status_code=413, detail="Profile photo must be 5 MB or smaller")
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded image is empty")

    current_user.profile_photo = content
    current_user.profile_photo_content_type = content_type
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/me/photo")
def get_profile_photo(current_user: User = Depends(get_current_user)):
    if current_user.profile_photo is None or current_user.profile_photo_content_type is None:
        raise HTTPException(status_code=404, detail="No profile photo has been uploaded")
    return Response(
        content=current_user.profile_photo,
        media_type=current_user.profile_photo_content_type,
        headers={"Cache-Control": "private, no-store"},
    )


@router.delete("/me/photo", status_code=status.HTTP_204_NO_CONTENT)
def delete_profile_photo(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.profile_photo = None
    current_user.profile_photo_content_type = None
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/password-reset/request", response_model=MessageResponse)
def request_password_reset(
    payload: PasswordResetRequest,
    db: Session = Depends(get_db),
):
    # Fail closed if mail delivery is not configured; don't create a token that
    # cannot be delivered. The response stays generic to avoid email discovery.
    if not all(
        (
            settings.SMTP_HOST,
            settings.EMAIL_FROM,
            settings.FRONTEND_PASSWORD_RESET_URL,
        )
    ):
        raise HTTPException(
            status_code=503,
            detail="Password recovery email is not configured",
        )

    email = str(payload.email).lower()
    user = db.scalar(select(User).where(User.email == email))
    if user is not None:
        raw_token = create_password_reset_token()
        user.password_reset_token_hash = hash_reset_token(raw_token)
        user.password_reset_expires_at = reset_token_expiry()
        db.commit()
        try:
            send_password_reset_email(user.email, raw_token)
        except (OSError, smtplib.SMTPException, RuntimeError):
            user.password_reset_token_hash = None
            user.password_reset_expires_at = None
            db.commit()
            logger.exception("Password reset email could not be sent")
            # Keep the public response the same so delivery failures don't
            # reveal whether an email address belongs to an account.

    return MessageResponse(
        message="If an account exists for this email, password-reset instructions will be sent."
    )


@router.post("/password-reset/confirm", response_model=MessageResponse)
def confirm_password_reset(
    payload: PasswordResetConfirm,
    db: Session = Depends(get_db),
):
    token_hash = hash_reset_token(payload.token)
    user = db.scalar(
        select(User).where(User.password_reset_token_hash == token_hash)
    )
    now = datetime.now(timezone.utc)
    if (
        user is None
        or user.password_reset_expires_at is None
        or user.password_reset_expires_at <= now
    ):
        raise HTTPException(status_code=400, detail="Reset link is invalid or expired")

    user.hashed_password = hash_password(payload.new_password.get_secret_value())
    user.password_reset_token_hash = None
    user.password_reset_expires_at = None
    user.auth_version += 1
    db.commit()
    return MessageResponse(message="Password has been reset successfully")
