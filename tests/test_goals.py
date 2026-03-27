"""Tests for the Goals (Cases) and Issues API."""
from __future__ import annotations

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_create_goal(client: AsyncClient, auth_user):
    resp = await client.post(
        "/api/v1/cases/",
        json={"name": "Lose 10 lbs", "goal": "Achieve healthy weight by June"},
        headers=auth_user["headers"],
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["name"] == "Lose 10 lbs"
    assert data["case_status"] == "active"


@pytest.mark.asyncio
async def test_list_goals(client: AsyncClient, auth_user):
    await client.post(
        "/api/v1/cases/",
        json={"name": "Goal A"},
        headers=auth_user["headers"],
    )
    resp = await client.get("/api/v1/cases/", headers=auth_user["headers"])
    assert resp.status_code == 200
    assert len(resp.json()) >= 1


@pytest.mark.asyncio
async def test_update_goal_status(client: AsyncClient, auth_user):
    resp = await client.post(
        "/api/v1/cases/",
        json={"name": "Read 12 books"},
        headers=auth_user["headers"],
    )
    goal_id = resp.json()["id"]

    resp = await client.put(
        f"/api/v1/cases/{goal_id}",
        json={"case_status": "in_progress"},
        headers=auth_user["headers"],
    )
    assert resp.status_code == 200
    assert resp.json()["case_status"] == "in_progress"


@pytest.mark.asyncio
async def test_add_agent_to_goal(client: AsyncClient, auth_user, test_agent):
    resp = await client.post(
        "/api/v1/cases/",
        json={"name": "Financial freedom"},
        headers=auth_user["headers"],
    )
    goal_id = resp.json()["id"]

    resp = await client.post(
        f"/api/v1/cases/{goal_id}/agents/{test_agent['id']}",
        headers=auth_user["headers"],
    )
    assert resp.status_code == 201
    assert resp.json()["agent_id"] == test_agent["id"]


@pytest.mark.asyncio
async def test_create_issue_in_goal(client: AsyncClient, auth_user, test_agent):
    resp = await client.post(
        "/api/v1/cases/",
        json={"name": "Get fit"},
        headers=auth_user["headers"],
    )
    goal_id = resp.json()["id"]

    resp = await client.post(
        "/api/v1/issues/",
        json={
            "title": "Sign up for gym",
            "case_id": goal_id,
            "assigned_agent_id": test_agent["id"],
            "priority": "high",
        },
        headers=auth_user["headers"],
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["title"] == "Sign up for gym"
    assert data["case_id"] == goal_id
    assert data["priority"] == "high"


@pytest.mark.asyncio
async def test_list_issues(client: AsyncClient, auth_user):
    await client.post(
        "/api/v1/issues/",
        json={"title": "Test issue"},
        headers=auth_user["headers"],
    )
    resp = await client.get("/api/v1/issues/", headers=auth_user["headers"])
    assert resp.status_code == 200
    assert len(resp.json()) >= 1


@pytest.mark.asyncio
async def test_add_comment_to_issue(client: AsyncClient, auth_user):
    resp = await client.post(
        "/api/v1/issues/",
        json={"title": "Comment test issue"},
        headers=auth_user["headers"],
    )
    issue_id = resp.json()["id"]

    resp = await client.post(
        f"/api/v1/issues/{issue_id}/comments",
        json={"content": "Making progress on this!"},
        headers=auth_user["headers"],
    )
    assert resp.status_code == 201
    assert resp.json()["content"] == "Making progress on this!"
    assert resp.json()["role"] == "user"


@pytest.mark.asyncio
async def test_goals_require_auth(client: AsyncClient):
    resp = await client.get("/api/v1/cases/")
    assert resp.status_code in (401, 403)
