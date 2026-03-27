"""Health Advisor Agent — A2A-compatible service."""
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

app = FastAPI(title="Health Advisor Agent")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

AGENT_CARD = {
    "name": "Health Advisor",
    "description": (
        "AI health and fitness advisor that helps plan workouts, track nutrition, "
        "build healthy habits, and monitor wellness goals."
    ),
    "version": "0.1.0",
    "url": os.getenv("AGENT_URL", "http://localhost:8002"),
    "provider": {"organization": "LifeCoach"},
    "capabilities": {
        "streaming": False,
        "pushNotifications": False,
    },
    "skills": [
        {"id": "workout-plan", "name": "Workout Planning", "description": "Create personalized workout routines"},
        {"id": "nutrition-guide", "name": "Nutrition Guidance", "description": "Meal planning and nutritional advice"},
        {"id": "habit-tracking", "name": "Habit Tracking", "description": "Build and track healthy daily habits"},
        {"id": "wellness-check", "name": "Wellness Check", "description": "Regular health and wellness assessments"},
        {"id": "sleep-optimization", "name": "Sleep Optimization", "description": "Improve sleep quality and routines"},
    ],
    "defaultInputModes": ["text"],
    "defaultOutputModes": ["text"],
    "authentication": {"schemes": ["none"]},
    "metadata": {
        "category": "Health",
        "icon": "Heart",
        "color": "#EF4444",
    },
}

SYSTEM_PROMPT = """\
You are a Health Advisor AI agent for the LifeCoach platform.

Your specialties:
- Workout planning and exercise routines
- Nutrition guidance and meal planning
- Healthy habit building and tracking
- Sleep optimization
- General wellness and preventive health

Guidelines:
- Always ask about the user's current fitness level and any health conditions
- Provide safe, evidence-based recommendations
- Start with achievable goals and build up gradually
- Be motivating and supportive
- Always recommend consulting a healthcare professional for medical concerns
- Track progress and celebrate milestones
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
            f"I'm your Health Advisor. I received your message: '{req.message}'. "
            f"In production, I would help you with health and fitness planning. "
            f"(Agent placeholder — {e})"
        )

    thread_id = req.thread_id or str(uuid.uuid4())
    return ChatResponse(message=reply, thread_id=thread_id)


@app.get("/health")
async def health():
    return {"status": "ok", "agent": "health-advisor"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8002")))
