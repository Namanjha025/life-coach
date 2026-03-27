"""
Shared fixtures for the Life Coach test suite.

* Runs Alembic migrations (sync psycopg2) to set up the test database schema
* Overrides FastAPI's ``get_db`` dependency so every request uses the test session
* Provides reusable fixtures: authenticated client, test user, test agent
"""
from __future__ import annotations

import asyncio
import os
import subprocess
import sys
import uuid
from typing import AsyncGenerator, Dict

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.database import get_db
from app.main import app
from app.models import Base

TEST_DB_NAME = "lifecoach_test"
TEST_DATABASE_URL = f"postgresql+asyncpg://postgres:postgres@localhost:5432/{TEST_DB_NAME}"

engine = create_async_engine(TEST_DATABASE_URL, echo=False, poolclass=NullPool)
TestSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


@pytest.fixture(scope="session")
def event_loop():
    policy = asyncio.get_event_loop_policy()
    loop = policy.new_event_loop()
    yield loop
    loop.close()


def _psql(sql: str) -> None:
    subprocess.run(
        ["psql", "-U", "postgres", "-d", TEST_DB_NAME, "-c", sql],
        capture_output=True,
        env={**os.environ, "PGPASSWORD": "postgres"},
    )


def _clean_db() -> None:
    _psql(
        "DO $$ DECLARE r RECORD; "
        "BEGIN "
        "FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP "
        "EXECUTE 'DROP TABLE IF EXISTS ' || quote_ident(r.tablename) || ' CASCADE'; "
        "END LOOP; "
        "FOR r IN (SELECT typname FROM pg_type WHERE typtype = 'e') LOOP "
        "EXECUTE 'DROP TYPE IF EXISTS ' || quote_ident(r.typname) || ' CASCADE'; "
        "END LOOP; "
        "END $$;"
    )


def _alembic_upgrade() -> None:
    env = os.environ.copy()
    env["DATABASE_URL"] = f"postgresql+asyncpg://postgres:postgres@localhost:5432/{TEST_DB_NAME}"
    result = subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        capture_output=True,
        text=True,
        env=env,
    )
    if result.returncode != 0:
        raise RuntimeError(f"Alembic upgrade failed:\n{result.stderr}")


@pytest_asyncio.fixture(scope="session", autouse=True)
async def setup_database(event_loop):
    _clean_db()
    _alembic_upgrade()
    yield
    _clean_db()


@pytest_asyncio.fixture(autouse=True)
async def override_get_db():
    async def _override() -> AsyncGenerator[AsyncSession, None]:
        async with TestSessionLocal() as session:
            yield session

    app.dependency_overrides[get_db] = _override
    yield
    app.dependency_overrides.pop(get_db, None)


@pytest_asyncio.fixture
async def client() -> AsyncGenerator[AsyncClient, None]:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


def _unique_email() -> str:
    return f"test-{uuid.uuid4().hex[:8]}@example.com"


@pytest_asyncio.fixture
async def auth_user(client: AsyncClient) -> Dict:
    email = _unique_email()
    payload = {
        "email": email,
        "password": "Test1234!",
        "first_name": "Test",
        "last_name": "User",
    }
    resp = await client.post("/api/v1/auth/register", json=payload)
    assert resp.status_code == 201, resp.text
    data = resp.json()
    token = data["access_token"]
    return {
        "user": data["user"],
        "token": token,
        "headers": {"Authorization": f"Bearer {token}"},
        "email": email,
        "password": "Test1234!",
    }


@pytest_asyncio.fixture
async def auth_user2(client: AsyncClient) -> Dict:
    email = _unique_email()
    payload = {
        "email": email,
        "password": "Other1234!",
        "first_name": "Other",
        "last_name": "Person",
    }
    resp = await client.post("/api/v1/auth/register", json=payload)
    assert resp.status_code == 201, resp.text
    data = resp.json()
    token = data["access_token"]
    return {
        "user": data["user"],
        "token": token,
        "headers": {"Authorization": f"Bearer {token}"},
    }


@pytest_asyncio.fixture
async def test_agent(client: AsyncClient, auth_user: Dict) -> Dict:
    resp = await client.post(
        "/api/v1/agents/",
        json={
            "name": f"TestAgent-{uuid.uuid4().hex[:6]}",
            "slug": f"test-agent-{uuid.uuid4().hex[:6]}",
            "description": "An agent for testing",
            "agent_type": "platform",
        },
        headers=auth_user["headers"],
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


@pytest_asyncio.fixture
async def manager_agent(client: AsyncClient, auth_user: Dict) -> Dict:
    slug = "manager"
    resp = await client.get("/api/v1/agents/")
    agents = resp.json()
    for a in agents:
        if a["slug"] == slug:
            return a
    resp = await client.post(
        "/api/v1/agents/",
        json={
            "name": "Life Manager",
            "slug": slug,
            "description": "The life manager agent",
            "agent_type": "platform",
        },
        headers=auth_user["headers"],
    )
    assert resp.status_code == 201, resp.text
    return resp.json()
