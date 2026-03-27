from __future__ import annotations

import datetime
import uuid
from typing import Optional

from sqlalchemy import Date, DateTime, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import ENUM, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin
from app.models.enums import TaskPriority, TaskStatus


class Task(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "tasks"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    status: Mapped[TaskStatus] = mapped_column(
        ENUM(TaskStatus, name="taskstatus", create_type=True, values_callable=lambda e: [x.value for x in e]),
        nullable=False,
        server_default=TaskStatus.PENDING.value,
    )
    priority: Mapped[Optional[TaskPriority]] = mapped_column(
        ENUM(TaskPriority, name="taskpriority", create_type=True, values_callable=lambda e: [x.value for x in e])
    )
    assigned_to: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("agents.id", ondelete="SET NULL"), index=True
    )
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL")
    )
    due_date: Mapped[Optional[datetime.date]] = mapped_column(Date)
    completed_at: Mapped[Optional[datetime.datetime]] = mapped_column(DateTime(timezone=True))

    user = relationship("User", foreign_keys=[user_id], backref="tasks")
    assignee = relationship("Agent", foreign_keys=[assigned_to])
    creator = relationship("User", foreign_keys=[created_by])
