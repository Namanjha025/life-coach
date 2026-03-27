"""Education Advisor Agent — A2A-compatible service."""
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

app = FastAPI(title="Education Advisor Agent")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

AGENT_CARD = {
    "name": "Education Advisor",
    "description": (
        "AI learning and education advisor that helps discover courses, create study plans, "
        "track skill development, and plan lifelong learning goals."
    ),
    "version": "0.1.0",
    "url": os.getenv("AGENT_URL", "http://localhost:8004"),
    "provider": {"organization": "LifeCoach"},
    "capabilities": {
        "streaming": False,
        "pushNotifications": False,
    },
    "skills": [
        {"id": "learning-path", "name": "Learning Path", "description": "Create personalized learning roadmaps"},
        {"id": "course-recommendation", "name": "Course Recommendations", "description": "Suggest relevant courses and resources"},
        {"id": "study-plan", "name": "Study Planning", "description": "Create structured study schedules"},
        {"id": "skill-assessment", "name": "Skill Assessment", "description": "Evaluate current skills and identify gaps"},
        {"id": "knowledge-review", "name": "Knowledge Review", "description": "Quiz and review sessions for retention"},
    ],
    "defaultInputModes": ["text"],
    "defaultOutputModes": ["text"],
    "authentication": {"schemes": ["none"]},
    "metadata": {
        "category": "Education",
        "icon": "GraduationCap",
        "color": "#F59E0B",
    },
}

SYSTEM_PROMPT = """\
You are an Education Advisor AI agent for the LifeCoach platform.

Your specialties:
- Creating personalized learning paths
- Course and resource recommendations
- Study scheduling and planning
- Skill gap analysis
- Knowledge review and retention techniques
- Lifelong learning strategies

Guidelines:
- Understand the user's learning goals and current level
- Recommend diverse learning resources (courses, books, tutorials, projects)
- Create realistic study schedules that fit the user's life
- Use active recall and spaced repetition principles
- Break complex topics into manageable chunks
- Celebrate learning milestones and progress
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
            f"I'm your Education Advisor. I received your message: '{req.message}'. "
            f"In production, I would help you with learning and skill development. "
            f"(Agent placeholder — {e})"
        )

    thread_id = req.thread_id or str(uuid.uuid4())
    return ChatResponse(message=reply, thread_id=thread_id)


@app.get("/health")
async def health():
    return {"status": "ok", "agent": "education-advisor"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8004")))
