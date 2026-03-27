from __future__ import annotations

from typing import List

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.agent import Agent
from app.models.enums import MessageRole
from app.models.message import Message
from app.models.team_agent import TeamAgent
from app.models.user import User
from app.schemas.message import MessageCreate, MessageOut

MANAGER_SLUG = "manager"

router = APIRouter(prefix="/api/v1/chat", tags=["manager-chat"])


async def _get_manager_agent(db: AsyncSession) -> Agent:
    """Fetch the Manager agent from the registry."""
    result = await db.execute(
        select(Agent).where(Agent.slug == MANAGER_SLUG, Agent.is_active == True)
    )
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Manager agent not configured",
        )
    return agent


async def _require_manager_on_team(
    user: User, agent: Agent, db: AsyncSession
) -> TeamAgent:
    """Verify Manager agent is on this user's team."""
    result = await db.execute(
        select(TeamAgent).where(
            TeamAgent.user_id == user.id,
            TeamAgent.agent_id == agent.id,
        )
    )
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Manager agent not assigned to your team",
        )
    return member


@router.get("/messages", response_model=List[MessageOut])
async def get_manager_messages(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    agent = await _get_manager_agent(db)
    await _require_manager_on_team(current_user, agent, db)

    result = await db.execute(
        select(Message)
        .where(Message.user_id == current_user.id, Message.agent_id == agent.id)
        .order_by(Message.created_at.asc())
    )
    return [MessageOut.model_validate(m) for m in result.scalars().all()]


@router.post("/invoke", response_model=MessageOut)
async def invoke_manager(
    data: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    agent = await _get_manager_agent(db)
    await _require_manager_on_team(current_user, agent, db)

    user_msg = Message(
        user_id=current_user.id,
        agent_id=agent.id,
        role=MessageRole.USER,
        content=data.content,
    )
    db.add(user_msg)
    await db.flush()

    reply_text = "[Manager response placeholder — agent integration pending]"

    if agent.endpoint_url:
        history_result = await db.execute(
            select(Message)
            .where(Message.user_id == current_user.id, Message.agent_id == agent.id)
            .order_by(Message.created_at.asc())
            .limit(50)
        )
        history = []
        for m in history_result.scalars().all():
            role_str = m.role.value if hasattr(m.role, "value") else str(m.role)
            history.append({
                "role": "assistant" if role_str in ("assistant", "ai") else "user",
                "content": m.content,
            })

        chat_url = agent.endpoint_url.rstrip("/") + "/chat"
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.post(chat_url, json={
                    "message": data.content,
                    "history": history,
                })
                resp.raise_for_status()
                reply_text = resp.json().get("message", reply_text)
        except Exception as e:
            reply_text = f"[Manager communication error: {e}]"

    assistant_msg = Message(
        user_id=current_user.id,
        agent_id=agent.id,
        role=MessageRole.ASSISTANT,
        content=reply_text,
    )
    db.add(assistant_msg)

    await db.commit()
    await db.refresh(assistant_msg)
    return MessageOut.model_validate(assistant_msg)
