from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class JournalEntryCreate(BaseModel):
    title: str
    body: str
    life_area: Optional[str] = None
    mood: Optional[str] = None


class JournalEntryUpdate(BaseModel):
    title: Optional[str] = None
    body: Optional[str] = None
    life_area: Optional[str] = None
    mood: Optional[str] = None


class JournalEntryOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    title: str
    body: str
    life_area: Optional[str] = None
    mood: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
