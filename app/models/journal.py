from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import ENUM, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin
from app.models.enums import JournalMood, LifeArea


class JournalEntry(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "journal_entries"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    mood: Mapped[Optional[JournalMood]] = mapped_column(
        ENUM(JournalMood, name="journalmood", create_type=True,
             values_callable=lambda e: [x.value for x in e]),
        nullable=True,
    )
    title: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    life_area: Mapped[Optional[LifeArea]] = mapped_column(
        ENUM(LifeArea, name="lifearea", create_type=True,
             values_callable=lambda e: [x.value for x in e]),
        nullable=True,
    )
    case_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("cases.id", ondelete="SET NULL"), nullable=True, index=True
    )
    agent_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("agents.id", ondelete="SET NULL"), nullable=True
    )

    user = relationship("User", backref="journal_entries")
    case = relationship("Case")
    agent = relationship("Agent")
