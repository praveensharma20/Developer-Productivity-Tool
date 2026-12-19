"""Create user-owned code snippets."""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261218_02"
down_revision: Union[str, Sequence[str], None] = "20261218_01"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "snippets",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=120), nullable=False),
        sa.Column("language", sa.String(length=40), nullable=False),
        sa.Column("description", sa.String(length=500), nullable=False, server_default=""),
        sa.Column("code", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_snippets_user_id"), "snippets", ["user_id"])
    op.create_index(op.f("ix_snippets_language"), "snippets", ["language"])


def downgrade() -> None:
    op.drop_index(op.f("ix_snippets_language"), table_name="snippets")
    op.drop_index(op.f("ix_snippets_user_id"), table_name="snippets")
    op.drop_table("snippets")
