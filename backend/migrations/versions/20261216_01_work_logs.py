"""Create authenticated daily work logs for time tracking.

Revision ID: 20261216_01
Revises: 20261215_02
Create Date: 2026-12-16
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261216_01"
down_revision: Union[str, Sequence[str], None] = "20261215_02"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "work_logs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("task_id", sa.Integer(), nullable=True),
        sa.Column("work_date", sa.Date(), nullable=False),
        sa.Column("duration_minutes", sa.Integer(), nullable=False),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "duration_minutes > 0 AND duration_minutes <= 1440",
            name="check_work_log_duration_minutes",
        ),
        sa.ForeignKeyConstraint(["task_id"], ["tasks.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_work_logs_user_id"), "work_logs", ["user_id"])
    op.create_index(op.f("ix_work_logs_task_id"), "work_logs", ["task_id"])
    op.create_index(op.f("ix_work_logs_work_date"), "work_logs", ["work_date"])


def downgrade() -> None:
    op.drop_index(op.f("ix_work_logs_work_date"), table_name="work_logs")
    op.drop_index(op.f("ix_work_logs_task_id"), table_name="work_logs")
    op.drop_index(op.f("ix_work_logs_user_id"), table_name="work_logs")
    op.drop_table("work_logs")
