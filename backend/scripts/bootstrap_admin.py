"""Create the first admin account interactively for a local/demo installation."""

from getpass import getpass

from sqlalchemy import func, select

from app.database.database import SessionLocal
from app.models.user import User
from app.services.security import hash_password


def main() -> None:
    with SessionLocal() as db:
        admin_count = db.scalar(select(func.count()).select_from(User).where(User.role == "admin"))
        if admin_count:
            print("An admin account already exists; no account was created.")
            return

        full_name = input("Admin full name: ").strip()
        email = input("Admin email: ").strip().lower()
        password = getpass("Admin password (at least 12 characters): ")

        if not full_name or len(password) < 12:
            raise SystemExit("Name is required and password must be at least 12 characters.")
        if db.scalar(select(User.id).where(User.email == email)) is not None:
            raise SystemExit("That email already belongs to an account; no changes were made.")

        db.add(
            User(
                full_name=full_name,
                email=email,
                hashed_password=hash_password(password),
                role="admin",
            )
        )
        db.commit()
        print(f"Admin account created for {email}. The password was not displayed or stored in plain text.")


if __name__ == "__main__":
    main()
