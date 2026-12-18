"""Add team assignment and user login tracking.

Revision ID: 20261218_01
Revises: 20261216_01
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261218_01"
down_revision: Union[str, Sequence[str], None] = "20261216_01"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "teams",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=100), nullable=False, unique=True),
        sa.Column("leader_id", sa.Integer(), nullable=True, unique=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["leader_id"], ["users.id"], ondelete="SET NULL"),
    )
    op.create_index(op.f("ix_teams_name"), "teams", ["name"], unique=True)
    op.add_column("users", sa.Column("team_id", sa.Integer(), nullable=True))
    op.add_column(
        "users",
        sa.Column("login_count", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column("users", sa.Column("last_login_at", sa.DateTime(timezone=True)))
    op.create_foreign_key(
        "fk_users_team_id_teams", "users", "teams", ["team_id"], ["id"], ondelete="SET NULL"
    )
    op.create_index(op.f("ix_users_team_id"), "users", ["team_id"])
    op.alter_column("users", "login_count", server_default=None)
    op.add_column("projects", sa.Column("team_id", sa.Integer(), nullable=True))
    op.create_foreign_key(
        "fk_projects_team_id_teams",
        "projects",
        "teams",
        ["team_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index(op.f("ix_projects_team_id"), "projects", ["team_id"])


def downgrade() -> None:
    op.drop_index(op.f("ix_projects_team_id"), table_name="projects")
    op.drop_constraint("fk_projects_team_id_teams", "projects", type_="foreignkey")
    op.drop_column("projects", "team_id")
    op.drop_index(op.f("ix_users_team_id"), table_name="users")
    op.drop_constraint("fk_users_team_id_teams", "users", type_="foreignkey")
    op.drop_column("users", "last_login_at")
    op.drop_column("users", "login_count")
    op.drop_column("users", "team_id")
    op.drop_index(op.f("ix_teams_name"), table_name="teams")
    op.drop_table("teams")
