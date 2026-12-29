
from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    LargeBinary,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.database import Base


class User(Base):
    __tablename__ = "users"

    __table_args__ = (
        CheckConstraint(
            "role IN ('admin', 'team_leader', 'developer')",
            name="check_user_role",
        ),
    )

    # Unique user ID
    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
    )

    # User's full name
    full_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    # Unique email address
    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        index=True,
        nullable=False,
    )

    # Store only the hashed password
    hashed_password: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    # User role
    role: Mapped[str] = mapped_column(
        String(20),
        default="developer",
        nullable=False,
    )

    # Account activation status
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )

    # Incrementing this invalidates previously issued access tokens.
    auth_version: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    team_id: Mapped[int | None] = mapped_column(
        ForeignKey("teams.id", ondelete="SET NULL"), nullable=True, index=True
    )
    login_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_login_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    profile_photo: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    profile_photo_content_type: Mapped[str | None] = mapped_column(
        String(50), nullable=True
    )

    two_factor_enabled: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
    )
    two_factor_secret_encrypted: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )
    two_factor_failed_attempts: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    two_factor_locked_until: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    two_factor_challenge_hash: Mapped[str | None] = mapped_column(
        String(64), nullable=True
    )
    two_factor_challenge_expires_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Only a hash of the one-time password-reset token is stored.
    password_reset_token_hash: Mapped[str | None] = mapped_column(
        String(64), nullable=True, unique=True, index=True
    )
    password_reset_expires_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Account creation timestamp
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    def __repr__(self):
        return (
            f"<User(id={self.id}, "
            f"email='{self.email}', "
            f"role='{self.role}')>"
        )
