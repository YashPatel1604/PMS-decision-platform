"""Store hand-entered BSE SmallCap year Start/End in the database.

Revision ID: i2j3k4l5m6n7
Revises: h1i2j3k4l5m6
Create Date: 2026-12-02 08:00:00.000000
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "i2j3k4l5m6n7"
down_revision: Union[str, Sequence[str], None] = "h1i2j3k4l5m6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "bse_smallcap_year_edits",
        sa.Column("year", sa.Integer(), primary_key=True, autoincrement=False),
        sa.Column("start", sa.Numeric(20, 4)),
        sa.Column("end", sa.Numeric(20, 4)),
        sa.Column("updated_by", sa.Integer()),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_table("bse_smallcap_year_edits")
