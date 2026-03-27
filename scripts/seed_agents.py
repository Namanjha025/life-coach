"""Seed the Life Coach platform with default advisor agents."""

import asyncio
import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import async_session
from app.models.agent import Agent


ADVISORS = [
    {
        "name": "Life Manager",
        "slug": "manager",
        "description": "Your central AI life manager. Helps you plan, prioritize, and execute across all areas of your life.",
        "agent_type": "platform",
        "category": "manager",
        "icon": "Brain",
        "color": "#8B5CF6",
        "life_area": None,
        "capabilities": ["planning", "prioritization", "goal-tracking", "journaling", "delegation"],
        "instructions": ["I am your Life Manager. I help you organize your life, track goals, and coordinate your advisors."],
    },
    {
        "name": "Finance Advisor",
        "slug": "finance-advisor",
        "description": "Tracks your finances, budgets, investments, and financial goals. Connects to bank accounts and provides insights.",
        "agent_type": "advisor",
        "category": "finance",
        "icon": "DollarSign",
        "color": "#10B981",
        "life_area": "finance",
        "capabilities": ["budget-tracking", "investment-analysis", "expense-categorization", "financial-planning"],
        "instructions": ["I am your Finance Advisor. I help you track spending, plan budgets, and reach financial goals."],
    },
    {
        "name": "Health Advisor",
        "slug": "health-advisor",
        "description": "Monitors your health goals, fitness routines, nutrition, and wellness habits.",
        "agent_type": "advisor",
        "category": "health",
        "icon": "Heart",
        "color": "#EF4444",
        "life_area": "health",
        "capabilities": ["fitness-tracking", "nutrition-planning", "habit-monitoring", "wellness-reminders"],
        "instructions": ["I am your Health Advisor. I help you maintain healthy habits, track fitness, and plan nutrition."],
    },
    {
        "name": "Work Advisor",
        "slug": "work-advisor",
        "description": "Manages your professional tasks, career planning, project tracking, and work-life balance.",
        "agent_type": "advisor",
        "category": "work",
        "icon": "Briefcase",
        "color": "#3B82F6",
        "life_area": "work",
        "capabilities": ["task-management", "career-planning", "project-tracking", "meeting-prep"],
        "instructions": ["I am your Work Advisor. I help you stay productive, manage projects, and advance your career."],
    },
    {
        "name": "Education Advisor",
        "slug": "education-advisor",
        "description": "Helps you learn new skills, track courses, manage study plans, and grow intellectually.",
        "agent_type": "advisor",
        "category": "education",
        "icon": "GraduationCap",
        "color": "#F59E0B",
        "life_area": "education",
        "capabilities": ["learning-paths", "course-tracking", "skill-assessment", "study-planning"],
        "instructions": ["I am your Education Advisor. I help you learn new things, track progress, and plan your growth."],
    },
    {
        "name": "Wellness Advisor",
        "slug": "wellness-advisor",
        "description": "Focuses on mental health, mindfulness, stress management, and emotional well-being.",
        "agent_type": "advisor",
        "category": "wellness",
        "icon": "Flower2",
        "color": "#EC4899",
        "life_area": "wellness",
        "capabilities": ["mindfulness", "stress-management", "mood-tracking", "meditation-guidance"],
        "instructions": ["I am your Wellness Advisor. I help you manage stress, practice mindfulness, and maintain emotional balance."],
    },
]


async def seed_agents():
    async with async_session() as db:
        for advisor_data in ADVISORS:
            result = await db.execute(
                select(Agent).where(Agent.slug == advisor_data["slug"])
            )
            existing = result.scalar_one_or_none()
            if existing:
                print(f"  Agent '{advisor_data['slug']}' already exists, skipping.")
                continue

            agent = Agent(**advisor_data)
            db.add(agent)
            print(f"  Created agent: {advisor_data['name']} ({advisor_data['slug']})")

        await db.commit()
    print("Agent seeding complete.")


if __name__ == "__main__":
    asyncio.run(seed_agents())
