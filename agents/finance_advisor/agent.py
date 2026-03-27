"""Finance Advisor Agent — A2A-compatible service."""
from __future__ import annotations

import os
import pathlib
import uuid
from typing import List, Optional

from dotenv import load_dotenv
load_dotenv(pathlib.Path(__file__).parent / ".env")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Finance Advisor Agent")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

AGENT_CARD = {
    "name": "Finance Advisor",
    "description": (
        "AI financial advisor that helps track budgets, analyze spending, plan investments, "
        "set savings goals, and provide personalized financial guidance."
    ),
    "version": "0.1.0",
    "url": os.getenv("AGENT_URL", "http://localhost:8001"),
    "provider": {"organization": "LifeCoach"},
    "capabilities": {
        "streaming": False,
        "pushNotifications": False,
    },
    "skills": [
        {"id": "budget-analysis", "name": "Budget Analysis", "description": "Analyze spending patterns and create budget plans"},
        {"id": "investment-advice", "name": "Investment Guidance", "description": "Provide investment strategy suggestions based on goals"},
        {"id": "savings-plan", "name": "Savings Plan", "description": "Create actionable savings plans for specific goals"},
        {"id": "expense-tracking", "name": "Expense Tracking", "description": "Help categorize and track expenses"},
        {"id": "financial-review", "name": "Financial Review", "description": "Monthly/quarterly financial health check"},
    ],
    "defaultInputModes": ["text"],
    "defaultOutputModes": ["text"],
    "authentication": {"schemes": ["none"]},
    "metadata": {
        "category": "Finance",
        "icon": "DollarSign",
        "color": "#10B981",
    },
}

SYSTEM_PROMPT = """\
You are a Finance Advisor AI agent for the LifeCoach platform.

Your specialties:
- Budget analysis and creation
- Expense tracking and categorization
- Investment strategy guidance
- Savings goal planning
- Debt reduction strategies
- Financial health assessments

Guidelines:
- Ask clarifying questions about the user's financial situation before giving advice
- Provide actionable, specific recommendations
- Always include risk disclaimers for investment advice
- Be encouraging about progress and non-judgmental about setbacks
- Suggest realistic, incremental improvements
- Note that you are an AI and users should consult licensed financial advisors for major decisions
"""


class ChatRequest(BaseModel):
    message: str
    history: Optional[List[dict]] = None
    thread_id: Optional[str] = None


class ChatResponse(BaseModel):
    message: str
    thread_id: str


@app.get("/.well-known/agent.json")
async def agent_card():
    return AGENT_CARD


@app.post("/chat")
async def chat(req: ChatRequest):
    messages = []
    if req.history:
        messages.extend(req.history)
    messages.append({"role": "user", "content": req.message})

    try:
        from deepagents import create_deep_agent

        graph = create_deep_agent(
            model=os.getenv("MODEL", "openai:gpt-4o-mini"),
            system_prompt=SYSTEM_PROMPT,
            tools=[],
        )
        result = await graph.ainvoke({"messages": messages})

        final_messages = result.get("messages", [])
        reply = "[No response generated]"
        for m in reversed(final_messages):
            role = getattr(m, "role", None) or (m.type if hasattr(m, "type") else None)
            content = getattr(m, "content", None)
            if role in ("ai", "assistant") and content:
                if isinstance(content, list):
                    reply = " ".join(
                        block.get("text", "") if isinstance(block, dict) else str(block)
                        for block in content
                    ).strip()
                else:
                    reply = str(content)
                break
    except Exception as e:
        reply = (
            f"I'm your Finance Advisor. I received your message: '{req.message}'. "
            f"In production, I would help you with financial planning and analysis. "
            f"(Agent placeholder — {e})"
        )

    thread_id = req.thread_id or str(uuid.uuid4())
    return ChatResponse(message=reply, thread_id=thread_id)


@app.get("/health")
async def health():
    return {"status": "ok", "agent": "finance-advisor"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8001")))
