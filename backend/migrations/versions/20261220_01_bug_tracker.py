"""Create bug tracker reports."""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261220_01"
down_revision: Union[str, Sequence[str], None] = "20261218_02"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "bugs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("severity", sa.String(length=20), server_default="medium", nullable=False),
        sa.Column("status", sa.String(length=20), server_default="open", nullable=False),
        sa.Column("project_id", sa.Integer(), nullable=True),
        sa.Column("reporter_id", sa.Integer(), nullable=False),
        sa.Column("assignee_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint("severity IN ('low', 'medium', 'high', 'critical')", name="check_bug_severity"),
        sa.CheckConstraint("status IN ('open', 'in_progress', 'resolved', 'closed')", name="check_bug_status"),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["reporter_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["assignee_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_bugs_title"), "bugs", ["title"])
    op.create_index(op.f("ix_bugs_project_id"), "bugs", ["project_id"])
    op.create_index(op.f("ix_bugs_reporter_id"), "bugs", ["reporter_id"])
    op.create_index(op.f("ix_bugs_assignee_id"), "bugs", ["assignee_id"])


def downgrade() -> None:
    op.drop_index(op.f("ix_bugs_assignee_id"), table_name="bugs")
    op.drop_index(op.f("ix_bugs_reporter_id"), table_name="bugs")
    op.drop_index(op.f("ix_bugs_project_id"), table_name="bugs")
    op.drop_index(op.f("ix_bugs_title"), table_name="bugs")
    op.drop_table("bugs")
