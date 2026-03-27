"""Tests for the Journal API."""
from __future__ import annotations

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_create_journal_entry(client: AsyncClient, auth_user):
    resp = await client.post(
        "/api/v1/journal/",
        json={
            "title": "My first entry",
            "content": "Had a productive day working on goals.",
            "mood": "good",
            "life_area": "personal",
        },
        headers=auth_user["headers"],
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["title"] == "My first entry"
    assert data["mood"] == "good"
    assert data["life_area"] == "personal"
    assert data["user_id"] == auth_user["user"]["id"]


@pytest.mark.asyncio
async def test_list_journal_entries(client: AsyncClient, auth_user):
    await client.post(
        "/api/v1/journal/",
        json={"content": "Entry 1", "life_area": "health"},
        headers=auth_user["headers"],
    )
    await client.post(
        "/api/v1/journal/",
        json={"content": "Entry 2", "life_area": "finance"},
        headers=auth_user["headers"],
    )

    resp = await client.get("/api/v1/journal/", headers=auth_user["headers"])
    assert resp.status_code == 200
    entries = resp.json()
    assert len(entries) >= 2


@pytest.mark.asyncio
async def test_list_journal_filter_by_life_area(client: AsyncClient, auth_user):
    await client.post(
        "/api/v1/journal/",
        json={"content": "Health entry", "life_area": "health"},
        headers=auth_user["headers"],
    )
    await client.post(
        "/api/v1/journal/",
        json={"content": "Work entry", "life_area": "work"},
        headers=auth_user["headers"],
    )

    resp = await client.get(
        "/api/v1/journal/?life_area=health",
        headers=auth_user["headers"],
    )
    assert resp.status_code == 200
    entries = resp.json()
    assert all(e["life_area"] == "health" for e in entries)


@pytest.mark.asyncio
async def test_get_journal_entry(client: AsyncClient, auth_user):
    resp = await client.post(
        "/api/v1/journal/",
        json={"content": "Test entry", "mood": "great"},
        headers=auth_user["headers"],
    )
    entry_id = resp.json()["id"]

    resp = await client.get(
        f"/api/v1/journal/{entry_id}",
        headers=auth_user["headers"],
    )
    assert resp.status_code == 200
    assert resp.json()["id"] == entry_id


@pytest.mark.asyncio
async def test_update_journal_entry(client: AsyncClient, auth_user):
    resp = await client.post(
        "/api/v1/journal/",
        json={"content": "Original content"},
        headers=auth_user["headers"],
    )
    entry_id = resp.json()["id"]

    resp = await client.put(
        f"/api/v1/journal/{entry_id}",
        json={"content": "Updated content", "mood": "okay"},
        headers=auth_user["headers"],
    )
    assert resp.status_code == 200
    assert resp.json()["content"] == "Updated content"
    assert resp.json()["mood"] == "okay"


@pytest.mark.asyncio
async def test_delete_journal_entry(client: AsyncClient, auth_user):
    resp = await client.post(
        "/api/v1/journal/",
        json={"content": "To be deleted"},
        headers=auth_user["headers"],
    )
    entry_id = resp.json()["id"]

    resp = await client.delete(
        f"/api/v1/journal/{entry_id}",
        headers=auth_user["headers"],
    )
    assert resp.status_code == 204

    resp = await client.get(
        f"/api/v1/journal/{entry_id}",
        headers=auth_user["headers"],
    )
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_journal_requires_auth(client: AsyncClient):
    resp = await client.get("/api/v1/journal/")
    assert resp.status_code in (401, 403)
