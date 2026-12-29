"""Add optional profile photos to users."""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261222_01"
down_revision: Union[str, Sequence[str], None] = "20261221_02"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("profile_photo", sa.LargeBinary(), nullable=True))
    op.add_column(
        "users", sa.Column("profile_photo_content_type", sa.String(length=50), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("users", "profile_photo_content_type")
    op.drop_column("users", "profile_photo")
