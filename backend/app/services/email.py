from email.message import EmailMessage
import smtplib
from urllib.parse import urlencode

from app.database.database import settings


def send_password_reset_email(email: str, token: str) -> None:
    required = (
        settings.SMTP_HOST,
        settings.EMAIL_FROM,
        settings.FRONTEND_PASSWORD_RESET_URL,
    )
    if not all(required):
        raise RuntimeError("Password-reset email is not configured")

    reset_url = (
        f"{settings.FRONTEND_PASSWORD_RESET_URL}"
        f"?{urlencode({'token': token})}"
    )
    message = EmailMessage()
    message["Subject"] = "Reset your Developer Productivity Tool password"
    message["From"] = settings.EMAIL_FROM
    message["To"] = email
    message.set_content(
        "We received a request to reset your password. "
        "Use this one-time link within the next "
        f"{settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES} minutes:\n\n"
        f"{reset_url}\n\n"
        "If you did not request this, you can ignore this email."
    )

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
        smtp.starttls()
        if settings.SMTP_USERNAME and settings.SMTP_PASSWORD:
            smtp.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
        smtp.send_message(message)


def send_notification_email(email: str, title: str, body: str, link: str) -> None:
    if not all((settings.SMTP_HOST, settings.EMAIL_FROM)):
        return
    message = EmailMessage()
    message["Subject"] = f"Developer Productivity Tool: {title}"
    message["From"] = settings.EMAIL_FROM
    message["To"] = email
    app_url = settings.FRONTEND_APP_URL.rstrip("/")
    target_url = f"{app_url}/{link.lstrip('/')}"
    message.set_content(f"{body}\n\nOpen the app to view it: {target_url}")
    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
            smtp.starttls()
            if settings.SMTP_USERNAME and settings.SMTP_PASSWORD:
                smtp.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            smtp.send_message(message)
    except (OSError, smtplib.SMTPException):
        import logging
        logging.getLogger(__name__).exception("Could not send notification email")
