# Life Coach

AI-powered personal life management platform. A central hub where domain-specific AI advisors help you manage every area of your life — finances, health, work, education, wellness, and more.

## Architecture

- **Backend**: FastAPI + SQLAlchemy async + PostgreSQL
- **Frontend**: React 19 + Vite + TypeScript + Tailwind CSS 4
- **Agents**: LangGraph-based microservices (A2A protocol)
- **Auth**: JWT-based authentication

## Core Concepts

| Concept | Description |
|---------|-------------|
| **Life Manager** | Central AI agent that coordinates everything |
| **Advisors** | Domain-specific agents (finance, health, work, education, wellness) |
| **Goals** (Cases) | High-level life objectives that group related issues |
| **Issues** | Atomic action items assigned to advisors |
| **Journal** | Personal journaling with mood tracking and life area tagging |
| **Team** | Your hired set of advisors |

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 20+
- PostgreSQL 15+

### Backend

```bash
# Create virtual environment
python3 -m venv .venv && source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy env and configure
cp .env.example .env
# Edit .env with your DATABASE_URL and OPENAI_API_KEY

# Setup database
bash scripts/setup-db.sh

# Run backend
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend dev server runs on `http://localhost:5173` and proxies API calls to the backend on port 8000.

## API Routes

| Route | Description |
|-------|-------------|
| `POST /api/v1/auth/register` | Register a new user |
| `POST /api/v1/auth/login` | Login |
| `GET /api/v1/chat/messages` | Life Manager chat history |
| `POST /api/v1/chat/invoke` | Send message to Life Manager |
| `GET /api/v1/agents/` | List all available agents |
| `GET /api/v1/agents/{id}/chat/messages` | Agent chat history |
| `POST /api/v1/agents/{id}/chat/invoke` | Chat with an agent |
| `GET /api/v1/team/` | List your hired advisors |
| `POST /api/v1/team/` | Hire an advisor |
| `GET /api/v1/cases/` | List goals |
| `GET /api/v1/issues/` | List issues |
| `GET /api/v1/journal/` | List journal entries |
| `GET /api/v1/calendar/` | List calendar events |
| `GET /api/v1/notifications/` | List notifications |
| `GET /api/v1/feed/` | Activity feed |

## Agent Microservices

Domain advisors can run as standalone microservices in the `agents/` directory. Each agent exposes:
- `/.well-known/agent.json` — A2A agent card
- `/chat` — Chat endpoint

Register external agents via `POST /api/v1/agents/register` with their base URL.
