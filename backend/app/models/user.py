
from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Integer,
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
