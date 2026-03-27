# LifeCoach — Advisor Agent Microservices

Each subfolder is an independent advisor agent service that runs as a FastAPI microservice with A2A protocol support.

## Advisors

| Advisor | Port | Life Area | Description |
|---------|------|-----------|-------------|
| `finance_advisor` | 8001 | Finance | Budget tracking, investment guidance, savings plans |
| `health_advisor` | 8002 | Health | Workout planning, nutrition, habit tracking |
| `work_advisor` | 8003 | Work | Task management, career planning, productivity |
| `education_advisor` | 8004 | Education | Learning paths, course recommendations, study plans |

## Setup

```bash
pip install -r requirements.txt

# Copy env for each advisor
cp finance_advisor/.env.example finance_advisor/.env
# Edit .env and set OPENAI_API_KEY
```

## Running

```bash
python finance_advisor/agent.py     # → http://localhost:8001
python health_advisor/agent.py      # → http://localhost:8002
python work_advisor/agent.py        # → http://localhost:8003
python education_advisor/agent.py   # → http://localhost:8004
```

## Register on the Platform

```bash
# Start an advisor first
python finance_advisor/agent.py

# Register via the platform API
curl -X POST http://localhost:8000/api/v1/agents/register \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"agent_url": "http://localhost:8001"}'
```

Each advisor exposes:
- `GET /.well-known/agent.json` — A2A agent card
- `POST /chat` — Chat endpoint
- `GET /health` — Health check
