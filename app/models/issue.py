from __future__ import annotations

import uuid
from datetime import date
from typing import Optional

from sqlalchemy import Boolean, Date, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import ENUM, JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin
from app.models.enums import (
    GoalStatus,
    IssueCommentRole,
    IssuePriority,
    IssueStatus,
)


class Case(Base, UUIDMixin, TimestampMixin):
    """A Goal — a high-level life objective that groups related issues/tasks."""

    __tablename__ = "cases"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    goal: Mapped[Optional[str]] = mapped_column(Text)
    case_status: Mapped[GoalStatus] = mapped_column(
        ENUM(GoalStatus, name="goalstatus", create_type=True,
             values_callable=lambda e: [x.value for x in e]),
        nullable=False, server_default=GoalStatus.ACTIVE.value,
    )
    icon: Mapped[Optional[str]] = mapped_column(String(50))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")

    user = relationship("User", backref="cases")
    agents = relationship("CaseAgent", back_populates="case", cascade="all, delete-orphan")
    issues = relationship("Issue", back_populates="case", cascade="all, delete-orphan")


class CaseAgent(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "case_agents"

    case_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("cases.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    agent_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("agents.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )

    case = relationship("Case", back_populates="agents")
    agent = relationship("Agent")


class Issue(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "issues"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    case_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("cases.id", ondelete="CASCADE"),
        nullable=True, index=True,
    )
    assigned_agent_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("agents.id", ondelete="SET NULL"),
        nullable=True, index=True,
    )
    created_by_agent_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("agents.id", ondelete="SET NULL"),
        nullable=True,
    )
    parent_issue_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("issues.id", ondelete="SET NULL"),
        nullable=True, index=True,
    )

    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    status: Mapped[IssueStatus] = mapped_column(
        ENUM(IssueStatus, name="issuestatus", create_type=True,
             values_callable=lambda e: [x.value for x in e]),
        nullable=False, server_default=IssueStatus.OPEN.value,
    )
    priority: Mapped[IssuePriority] = mapped_column(
        ENUM(IssuePriority, name="issuepriority", create_type=True,
             values_callable=lambda e: [x.value for x in e]),
        nullable=False, server_default=IssuePriority.MEDIUM.value,
    )
    acceptance_criteria: Mapped[Optional[list]] = mapped_column(JSONB)
    due_date: Mapped[Optional[date]] = mapped_column(Date)

    user = relationship("User")
    case = relationship("Case", back_populates="issues")
    assigned_agent = relationship("Agent", foreign_keys=[assigned_agent_id])
    created_by_agent = relationship("Agent", foreign_keys=[created_by_agent_id])
    parent_issue = relationship("Issue", remote_side="Issue.id", backref="sub_issues")
    comments = relationship("IssueComment", back_populates="issue", cascade="all, delete-orphan")


class IssueComment(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "issue_comments"

    issue_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("issues.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    agent_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("agents.id", ondelete="SET NULL"),
        nullable=True,
    )
    role: Mapped[IssueCommentRole] = mapped_column(
        ENUM(IssueCommentRole, name="issuecommentrole", create_type=True,
             values_callable=lambda e: [x.value for x in e]),
        nullable=False,
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)

    issue = relationship("Issue", back_populates="comments")
    user = relationship("User")
    agent = relationship("Agent")
