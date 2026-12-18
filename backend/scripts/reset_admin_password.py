"""Reset a local admin account password without echoing it to the terminal."""

from getpass import getpass

from sqlalchemy import select

from app.database.database import SessionLocal
from app.models.user import User
from app.services.security import hash_password


def main() -> None:
    email = input("Admin email to reset: ").strip().lower()
    new_password = getpass("New password (at least 12 characters): ")
    confirm_password = getpass("Re-enter new password: ")

    if len(new_password) < 12:
        raise SystemExit("Password must be at least 12 characters. No changes were made.")
    if new_password != confirm_password:
        raise SystemExit("Passwords do not match. No changes were made.")

    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == email, User.role == "admin"))
        if user is None:
            raise SystemExit("No admin account with that email was found. No changes were made.")

        user.hashed_password = hash_password(new_password)
        user.auth_version += 1
        db.commit()

    print("Admin password reset successfully. The password was not displayed or stored in plain text.")


if __name__ == "__main__":
    main()
