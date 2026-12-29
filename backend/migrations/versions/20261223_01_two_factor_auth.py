"""Add TOTP two-step authentication fields to users."""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261223_01"
down_revision: Union[str, Sequence[str], None] = "20261222_01"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("two_factor_enabled", sa.Boolean(), server_default=sa.false(), nullable=False),
    )
    op.add_column(
        "users", sa.Column("two_factor_secret_encrypted", sa.String(length=255), nullable=True)
    )
    op.add_column(
        "users",
        sa.Column("two_factor_failed_attempts", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column(
        "users", sa.Column("two_factor_locked_until", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        "users", sa.Column("two_factor_challenge_hash", sa.String(length=64), nullable=True)
    )
    op.add_column(
        "users",
        sa.Column("two_factor_challenge_expires_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("users", "two_factor_challenge_expires_at")
    op.drop_column("users", "two_factor_challenge_hash")
    op.drop_column("users", "two_factor_locked_until")
    op.drop_column("users", "two_factor_failed_attempts")
    op.drop_column("users", "two_factor_secret_encrypted")
    op.drop_column("users", "two_factor_enabled")
