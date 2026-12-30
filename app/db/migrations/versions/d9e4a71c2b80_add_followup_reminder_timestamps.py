"""add follow-up reminder delivery timestamps

Revision ID: d9e4a71c2b80
Revises: c7a9e4d2f610
Create Date: 2026-12-30
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d9e4a71c2b80"
down_revision: Union[str, Sequence[str], None] = "c7a9e4d2f610"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "followups",
        sa.Column("due_reminder_sent_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "followups",
        sa.Column("overdue_reminder_sent_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("followups", "overdue_reminder_sent_at")
    op.drop_column("followups", "due_reminder_sent_at")
