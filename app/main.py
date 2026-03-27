from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import (
    agents,
    auth,
    calendar,
    documents,
    feed,
    issues,
    journal,
    manager,
    notifications,
    tasks,
    team,
)

app = FastAPI(
    title="Life Coach API",
    description="AI-powered personal life management platform",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(agents.registry_router)
app.include_router(agents.chat_router)
app.include_router(manager.router)
app.include_router(team.router)
app.include_router(issues.cases_router)
app.include_router(issues.issues_router)
app.include_router(calendar.router)
app.include_router(tasks.router)
app.include_router(documents.router)
app.include_router(notifications.router)
app.include_router(feed.router)
app.include_router(journal.router)


@app.get("/health")
async def health_check():
    return {"status": "ok"}
