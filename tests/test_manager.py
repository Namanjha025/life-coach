"""Tests for /api/v1/chat — Manager agent chat."""
from __future__ import annotations

from typing import Dict

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_manager_not_on_team(client: AsyncClient, auth_user: Dict):
    """GET /chat/messages returns error when manager is not on user's team."""
    resp = await client.get(
        "/api/v1/chat/messages",
        headers=auth_user["headers"],
    )
    assert resp.status_code in (404, 503)


@pytest.mark.asyncio
async def test_manager_get_messages(
    client: AsyncClient, auth_user: Dict, manager_agent: Dict
):
    """GET /chat/messages returns messages when manager is on team."""
    await client.post(
        "/api/v1/team/",
        json={"agent_id": manager_agent["id"]},
        headers=auth_user["headers"],
    )

    resp = await client.get(
        "/api/v1/chat/messages",
        headers=auth_user["headers"],
    )
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)


@pytest.mark.asyncio
async def test_manager_invoke(
    client: AsyncClient, auth_user: Dict, manager_agent: Dict
):
    """POST /chat/invoke sends a user message and receives an assistant response."""
    await client.post(
        "/api/v1/team/",
        json={"agent_id": manager_agent["id"]},
        headers=auth_user["headers"],
    )

    resp = await client.post(
        "/api/v1/chat/invoke",
        json={"content": "Hello, Manager!"},
        headers=auth_user["headers"],
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["role"] == "assistant"
    assert data["content"] is not None
    assert data["agent_id"] == manager_agent["id"]


@pytest.mark.asyncio
async def test_manager_messages_after_invoke(
    client: AsyncClient, auth_user: Dict, manager_agent: Dict
):
    """After invoking the manager, GET /chat/messages includes both user and assistant messages."""
    await client.post(
        "/api/v1/team/",
        json={"agent_id": manager_agent["id"]},
        headers=auth_user["headers"],
    )

    await client.post(
        "/api/v1/chat/invoke",
        json={"content": "What should I do next?"},
        headers=auth_user["headers"],
    )

    resp = await client.get(
        "/api/v1/chat/messages",
        headers=auth_user["headers"],
    )
    assert resp.status_code == 200
    messages = resp.json()
    roles = [m["role"] for m in messages]
    assert "user" in roles
    assert "assistant" in roles


@pytest.mark.asyncio
async def test_manager_unauthenticated(client: AsyncClient):
    """Unauthenticated access to manager chat returns 401."""
    resp = await client.get("/api/v1/chat/messages")
    assert resp.status_code == 401
