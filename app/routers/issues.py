from __future__ import annotations

import uuid
from typing import List, Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.agent import Agent
from app.models.issue import Case, CaseAgent, Issue, IssueComment
from app.models.notification import Notification
from app.models.user import User
from app.models.enums import IssueStatus
from app.schemas.issue import (
    AcceptanceCriterion,
    CaseAgentOut,
    CaseCreate,
    CaseOut,
    CaseSummary,
    CaseUpdate,
    IssueCommentCreate,
    IssueCommentOut,
    IssueCreate,
    IssueOut,
    IssueSummary,
    IssueUpdate,
)

cases_router = APIRouter(prefix="/api/v1/cases", tags=["cases"])
issues_router = APIRouter(prefix="/api/v1/issues", tags=["issues"])


# ── helpers ───────────────────────────────────────────────────────


async def _get_case(case_id: uuid.UUID, current_user: User, db: AsyncSession) -> Case:
    result = await db.execute(
        select(Case).where(
            Case.id == case_id,
            Case.user_id == current_user.id,
            Case.is_active == True,
        )
    )
    case = result.scalar_one_or_none()
    if case is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found")
    return case


def _case_agent_out(ca: CaseAgent) -> CaseAgentOut:
    agent = ca.agent
    return CaseAgentOut(
        id=ca.id,
        agent_id=ca.agent_id,
        agent_name=agent.name if agent else None,
        agent_slug=agent.slug if agent else None,
        agent_description=agent.description if agent else None,
        agent_category=agent.category if agent else None,
        agent_icon=agent.icon if agent else None,
        agent_color=agent.color if agent else None,
        created_at=ca.created_at,
    )


def _issue_out(issue: Issue, comment_count: int = 0, sub_issue_count: int = 0) -> IssueOut:
    agent = issue.assigned_agent
    case = issue.case
    criteria = issue.acceptance_criteria
    parsed_criteria = None
    if criteria:
        parsed_criteria = [AcceptanceCriterion(**c) if isinstance(c, dict) else c for c in criteria]
    return IssueOut(
        id=issue.id,
        user_id=issue.user_id,
        case_id=issue.case_id,
        assigned_agent_id=issue.assigned_agent_id,
        created_by_agent_id=issue.created_by_agent_id,
        parent_issue_id=issue.parent_issue_id,
        title=issue.title,
        description=issue.description,
        status=issue.status,
        priority=issue.priority,
        acceptance_criteria=parsed_criteria,
        due_date=issue.due_date,
        created_at=issue.created_at,
        updated_at=issue.updated_at,
        assigned_agent_name=agent.name if agent else None,
        assigned_agent_icon=agent.icon if agent else None,
        assigned_agent_color=agent.color if agent else None,
        case_name=case.name if case else None,
        comment_count=comment_count,
        sub_issue_count=sub_issue_count,
    )


def _issue_summary(issue: Issue, comment_count: int = 0) -> IssueSummary:
    agent = issue.assigned_agent
    criteria = issue.acceptance_criteria or []
    return IssueSummary(
        id=issue.id,
        case_id=issue.case_id,
        title=issue.title,
        status=issue.status,
        priority=issue.priority,
        assigned_agent_id=issue.assigned_agent_id,
        assigned_agent_name=agent.name if agent else None,
        assigned_agent_icon=agent.icon if agent else None,
        assigned_agent_color=agent.color if agent else None,
        due_date=issue.due_date,
        comment_count=comment_count,
        criteria_total=len(criteria),
        criteria_met=sum(1 for c in criteria if (c.get("is_met") if isinstance(c, dict) else False)),
        created_at=issue.created_at,
    )


def _comment_out(c: IssueComment) -> IssueCommentOut:
    agent = c.agent
    return IssueCommentOut(
        id=c.id,
        issue_id=c.issue_id,
        user_id=c.user_id,
        agent_id=c.agent_id,
        role=c.role,
        content=c.content,
        agent_name=agent.name if agent else None,
        agent_icon=agent.icon if agent else None,
        agent_color=agent.color if agent else None,
        created_at=c.created_at,
    )


# ═══════════════════════════════════════════════════════════════════
#  CASE endpoints
# ═══════════════════════════════════════════════════════════════════


@cases_router.get("/", response_model=List[CaseSummary])
async def list_cases(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Case)
        .where(Case.user_id == current_user.id, Case.is_active == True)
        .options(selectinload(Case.agents), selectinload(Case.issues))
        .order_by(Case.created_at.desc())
    )
    cases = result.scalars().all()
    summaries = []
    for c in cases:
        summaries.append(CaseSummary(
            id=c.id,
            name=c.name,
            case_status=c.case_status,
            goal=c.goal,
            icon=c.icon,
            agent_count=len(c.agents),
            issue_count=len(c.issues),
            issue_done_count=sum(1 for i in c.issues if i.status == IssueStatus.DONE),
            created_at=c.created_at,
        ))
    return summaries


@cases_router.post("/", response_model=CaseOut, status_code=status.HTTP_201_CREATED)
async def create_case(
    data: CaseCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    case = Case(user_id=current_user.id, **data.model_dump())
    db.add(case)
    await db.commit()
    await db.refresh(case)
    return CaseOut(
        id=case.id, user_id=case.user_id, name=case.name, goal=case.goal,
        case_status=case.case_status, icon=case.icon, is_active=case.is_active,
        created_at=case.created_at, updated_at=case.updated_at,
    )


@cases_router.get("/{case_id}", response_model=CaseOut)
async def get_case(
    case_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Case)
        .where(Case.id == case_id, Case.user_id == current_user.id)
        .options(
            selectinload(Case.agents).selectinload(CaseAgent.agent),
            selectinload(Case.issues),
        )
    )
    case = result.scalar_one_or_none()
    if case is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found")
    return CaseOut(
        id=case.id, user_id=case.user_id, name=case.name, goal=case.goal,
        case_status=case.case_status, icon=case.icon, is_active=case.is_active,
        created_at=case.created_at, updated_at=case.updated_at,
        agents=[_case_agent_out(ca) for ca in case.agents],
        issue_count=len(case.issues),
        issue_done_count=sum(1 for i in case.issues if i.status == IssueStatus.DONE),
    )


@cases_router.put("/{case_id}", response_model=CaseOut)
async def update_case(
    case_id: uuid.UUID,
    data: CaseUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    case = await _get_case(case_id, current_user, db)
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(case, key, value)
    await db.commit()
    await db.refresh(case)
    return CaseOut(
        id=case.id, user_id=case.user_id, name=case.name, goal=case.goal,
        case_status=case.case_status, icon=case.icon, is_active=case.is_active,
        created_at=case.created_at, updated_at=case.updated_at,
    )


# ── case agents ───────────────────────────────────────────────────


@cases_router.post("/{case_id}/agents/{agent_id}", response_model=CaseAgentOut, status_code=status.HTTP_201_CREATED)
async def add_agent_to_case(
    case_id: uuid.UUID,
    agent_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    case = await _get_case(case_id, current_user, db)
    agent = await db.get(Agent, agent_id)
    if agent is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")

    existing = await db.execute(
        select(CaseAgent).where(CaseAgent.case_id == case.id, CaseAgent.agent_id == agent_id)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Agent already in case")

    ca = CaseAgent(case_id=case.id, agent_id=agent_id)
    db.add(ca)
    await db.commit()
    await db.refresh(ca)
    ca.agent = agent
    return _case_agent_out(ca)


@cases_router.delete("/{case_id}/agents/{agent_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_agent_from_case(
    case_id: uuid.UUID,
    agent_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    case = await _get_case(case_id, current_user, db)
    result = await db.execute(
        select(CaseAgent).where(CaseAgent.case_id == case.id, CaseAgent.agent_id == agent_id)
    )
    ca = result.scalar_one_or_none()
    if ca is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not in case")
    await db.delete(ca)
    await db.commit()


# ═══════════════════════════════════════════════════════════════════
#  ISSUE endpoints
# ═══════════════════════════════════════════════════════════════════


@issues_router.get("/", response_model=List[IssueSummary])
async def list_issues(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    case_id: Optional[uuid.UUID] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    priority: Optional[str] = Query(None),
    assigned_agent_id: Optional[uuid.UUID] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
):
    query = (
        select(Issue)
        .where(Issue.user_id == current_user.id)
        .options(selectinload(Issue.assigned_agent))
    )
    if case_id is not None:
        query = query.where(Issue.case_id == case_id)
    if status_filter is not None:
        query = query.where(Issue.status == status_filter)
    if priority is not None:
        query = query.where(Issue.priority == priority)
    if assigned_agent_id is not None:
        query = query.where(Issue.assigned_agent_id == assigned_agent_id)

    query = query.order_by(Issue.created_at.desc()).offset(offset).limit(limit)
    result = await db.execute(query)
    issues = result.scalars().all()

    issue_ids = [i.id for i in issues]
    comment_counts: dict = {}
    if issue_ids:
        cc_result = await db.execute(
            select(IssueComment.issue_id, func.count(IssueComment.id))
            .where(IssueComment.issue_id.in_(issue_ids))
            .group_by(IssueComment.issue_id)
        )
        comment_counts = dict(cc_result.all())

    return [_issue_summary(i, comment_counts.get(i.id, 0)) for i in issues]


@issues_router.post("/", response_model=IssueOut, status_code=status.HTTP_201_CREATED)
async def create_issue(
    data: IssueCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if data.case_id:
        case = await db.execute(
            select(Case).where(Case.id == data.case_id, Case.user_id == current_user.id)
        )
        if not case.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found")

    criteria_json = None
    if data.acceptance_criteria:
        criteria_json = [c.model_dump() for c in data.acceptance_criteria]

    issue = Issue(
        user_id=current_user.id,
        case_id=data.case_id,
        assigned_agent_id=data.assigned_agent_id,
        parent_issue_id=data.parent_issue_id,
        title=data.title,
        description=data.description,
        priority=data.priority,
        acceptance_criteria=criteria_json,
        due_date=data.due_date,
    )
    db.add(issue)
    await db.commit()
    await db.refresh(issue)

    result = await db.execute(
        select(Issue)
        .where(Issue.id == issue.id)
        .options(selectinload(Issue.assigned_agent), selectinload(Issue.case))
    )
    return _issue_out(result.scalar_one())


@issues_router.get("/{issue_id}", response_model=IssueOut)
async def get_issue(
    issue_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Issue)
        .where(Issue.id == issue_id, Issue.user_id == current_user.id)
        .options(
            selectinload(Issue.assigned_agent),
            selectinload(Issue.case),
            selectinload(Issue.comments),
        )
    )
    issue = result.scalar_one_or_none()
    if issue is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")

    sub_count = await db.scalar(
        select(func.count(Issue.id)).where(Issue.parent_issue_id == issue.id)
    ) or 0

    return _issue_out(issue, comment_count=len(issue.comments), sub_issue_count=sub_count)


@issues_router.put("/{issue_id}", response_model=IssueOut)
async def update_issue(
    issue_id: uuid.UUID,
    data: IssueUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Issue).where(Issue.id == issue_id, Issue.user_id == current_user.id)
    )
    issue = result.scalar_one_or_none()
    if issue is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")

    updates = data.model_dump(exclude_unset=True)
    if "acceptance_criteria" in updates and updates["acceptance_criteria"] is not None:
        updates["acceptance_criteria"] = [c.model_dump() for c in data.acceptance_criteria]

    for key, value in updates.items():
        setattr(issue, key, value)

    await db.commit()

    result = await db.execute(
        select(Issue)
        .where(Issue.id == issue.id)
        .options(selectinload(Issue.assigned_agent), selectinload(Issue.case))
    )
    return _issue_out(result.scalar_one())


@issues_router.put("/{issue_id}/criteria/{index}", response_model=IssueOut)
async def toggle_criterion(
    issue_id: uuid.UUID,
    index: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Issue).where(Issue.id == issue_id, Issue.user_id == current_user.id)
    )
    issue = result.scalar_one_or_none()
    if issue is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")

    criteria = list(issue.acceptance_criteria or [])
    if index < 0 or index >= len(criteria):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid criterion index")

    criteria[index] = {**criteria[index], "is_met": not criteria[index].get("is_met", False)}
    issue.acceptance_criteria = criteria
    from sqlalchemy.orm.attributes import flag_modified
    flag_modified(issue, "acceptance_criteria")

    await db.commit()

    result = await db.execute(
        select(Issue)
        .where(Issue.id == issue.id)
        .options(selectinload(Issue.assigned_agent), selectinload(Issue.case))
    )
    return _issue_out(result.scalar_one())


# ── issue comments ────────────────────────────────────────────────


@issues_router.get("/{issue_id}/comments", response_model=List[IssueCommentOut])
async def list_comments(
    issue_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
):
    issue_check = await db.execute(
        select(Issue.id).where(Issue.id == issue_id, Issue.user_id == current_user.id)
    )
    if not issue_check.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")

    result = await db.execute(
        select(IssueComment)
        .where(IssueComment.issue_id == issue_id)
        .options(selectinload(IssueComment.agent))
        .order_by(IssueComment.created_at.asc())
        .offset(offset).limit(limit)
    )
    return [_comment_out(c) for c in result.scalars().all()]


@issues_router.post("/{issue_id}/comments", response_model=IssueCommentOut, status_code=status.HTTP_201_CREATED)
async def add_comment(
    issue_id: uuid.UUID,
    data: IssueCommentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Issue)
        .where(Issue.id == issue_id, Issue.user_id == current_user.id)
        .options(selectinload(Issue.assigned_agent))
    )
    issue = result.scalar_one_or_none()
    if issue is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")

    comment = IssueComment(
        issue_id=issue.id,
        user_id=current_user.id,
        role="user",
        content=data.content,
    )
    db.add(comment)
    await db.flush()

    out = [_comment_out(comment)]

    # Proxy to assigned agent if it has an endpoint_url
    if issue.assigned_agent and issue.assigned_agent.endpoint_url:
        agent = issue.assigned_agent
        chat_url = agent.endpoint_url.rstrip("/") + "/chat"

        hist_result = await db.execute(
            select(IssueComment)
            .where(IssueComment.issue_id == issue.id)
            .order_by(IssueComment.created_at.asc())
            .limit(50)
        )
        history = []
        for m in hist_result.scalars().all():
            role_str = m.role.value if hasattr(m.role, "value") else str(m.role)
            history.append({
                "role": "assistant" if role_str == "agent" else "user",
                "content": m.content,
            })

        reply_text = "[Agent did not respond]"
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.post(chat_url, json={
                    "message": data.content,
                    "history": history,
                })
                resp.raise_for_status()
                reply_text = resp.json().get("message", reply_text)
        except Exception as e:
            reply_text = f"[Agent communication error: {e}]"

        agent_comment = IssueComment(
            issue_id=issue.id,
            agent_id=agent.id,
            role="agent",
            content=reply_text,
        )
        db.add(agent_comment)
        await db.flush()

        result = await db.execute(
            select(IssueComment)
            .where(IssueComment.id == agent_comment.id)
            .options(selectinload(IssueComment.agent))
        )
        out.append(_comment_out(result.scalar_one()))

    await db.commit()
    # Return only the last comment (agent reply if available, else user comment)
    return out[-1]
