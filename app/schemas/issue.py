from __future__ import annotations

import datetime
import uuid
from typing import Any, List, Optional

from pydantic import BaseModel

from app.models.enums import GoalStatus, IssueCommentRole, IssuePriority, IssueStatus


# ── Acceptance Criteria ─────────────────────────────────────────

class AcceptanceCriterion(BaseModel):
    text: str
    is_met: bool = False


# ── Case schemas ────────────────────────────────────────────────

class CaseCreate(BaseModel):
    name: str
    goal: Optional[str] = None
    icon: Optional[str] = None


class CaseUpdate(BaseModel):
    name: Optional[str] = None
    goal: Optional[str] = None
    icon: Optional[str] = None
    case_status: Optional[GoalStatus] = None


class CaseAgentOut(BaseModel):
    id: uuid.UUID
    agent_id: uuid.UUID
    agent_name: Optional[str] = None
    agent_slug: Optional[str] = None
    agent_description: Optional[str] = None
    agent_category: Optional[str] = None
    agent_icon: Optional[str] = None
    agent_color: Optional[str] = None
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


class CaseOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    name: str
    goal: Optional[str] = None
    case_status: GoalStatus = GoalStatus.ACTIVE
    icon: Optional[str] = None
    is_active: bool
    created_at: datetime.datetime
    updated_at: datetime.datetime
    agents: List[CaseAgentOut] = []
    issue_count: int = 0
    issue_done_count: int = 0

    model_config = {"from_attributes": True}


class CaseSummary(BaseModel):
    id: uuid.UUID
    name: str
    case_status: GoalStatus = GoalStatus.ACTIVE
    goal: Optional[str] = None
    icon: Optional[str] = None
    agent_count: int = 0
    issue_count: int = 0
    issue_done_count: int = 0
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


# ── Issue schemas ───────────────────────────────────────────────

class IssueCreate(BaseModel):
    title: str
    description: Optional[str] = None
    case_id: Optional[uuid.UUID] = None
    assigned_agent_id: Optional[uuid.UUID] = None
    parent_issue_id: Optional[uuid.UUID] = None
    priority: IssuePriority = IssuePriority.MEDIUM
    acceptance_criteria: Optional[List[AcceptanceCriterion]] = None
    due_date: Optional[datetime.date] = None


class IssueUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    case_id: Optional[uuid.UUID] = None
    assigned_agent_id: Optional[uuid.UUID] = None
    status: Optional[IssueStatus] = None
    priority: Optional[IssuePriority] = None
    acceptance_criteria: Optional[List[AcceptanceCriterion]] = None
    due_date: Optional[datetime.date] = None


class IssueOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    case_id: Optional[uuid.UUID] = None
    assigned_agent_id: Optional[uuid.UUID] = None
    created_by_agent_id: Optional[uuid.UUID] = None
    parent_issue_id: Optional[uuid.UUID] = None
    title: str
    description: Optional[str] = None
    status: IssueStatus
    priority: IssuePriority
    acceptance_criteria: Optional[List[AcceptanceCriterion]] = None
    due_date: Optional[datetime.date] = None
    created_at: datetime.datetime
    updated_at: datetime.datetime
    # joined fields
    assigned_agent_name: Optional[str] = None
    assigned_agent_icon: Optional[str] = None
    assigned_agent_color: Optional[str] = None
    case_name: Optional[str] = None
    comment_count: int = 0
    sub_issue_count: int = 0

    model_config = {"from_attributes": True}


class IssueSummary(BaseModel):
    id: uuid.UUID
    case_id: Optional[uuid.UUID] = None
    title: str
    status: IssueStatus
    priority: IssuePriority
    assigned_agent_id: Optional[uuid.UUID] = None
    assigned_agent_name: Optional[str] = None
    assigned_agent_icon: Optional[str] = None
    assigned_agent_color: Optional[str] = None
    due_date: Optional[datetime.date] = None
    comment_count: int = 0
    criteria_total: int = 0
    criteria_met: int = 0
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


# ── Issue Comment schemas ───────────────────────────────────────

class IssueCommentCreate(BaseModel):
    content: str


class IssueCommentOut(BaseModel):
    id: uuid.UUID
    issue_id: uuid.UUID
    user_id: Optional[uuid.UUID] = None
    agent_id: Optional[uuid.UUID] = None
    role: IssueCommentRole
    content: str
    agent_name: Optional[str] = None
    agent_icon: Optional[str] = None
    agent_color: Optional[str] = None
    created_at: datetime.datetime

    model_config = {"from_attributes": True}
