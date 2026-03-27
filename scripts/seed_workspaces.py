"""Seed agents, cases, issues, comments, notifications, and feed events.

Uses the first founder account (marcus.chen@demo.com) from seed_profiles.py.
Requires the backend to be running and seed_profiles.py to have been run first.

Usage:
    python3 scripts/seed_workspaces.py
"""
import asyncio
import httpx

BASE = "http://localhost:8000/api/v1"
FOUNDER_EMAIL = "marcus.chen@demo.com"
FOUNDER_PASSWORD = "Demo1234!"

AGENTS = [
    {
        "name": "Manager",
        "slug": "manager",
        "description": "Your personal startup concierge. Understands what you need, finds the right specialist agent, creates cases, and tracks the big picture.",
        "agent_type": "platform",
        "category": "Management",
        "icon": "Sparkles",
        "color": "#818cf8",
        "capabilities": [
            "Find specialist agents",
            "Create cases",
            "Assign agents to cases",
            "Track progress",
            "Orchestrate workflows",
        ],
        "instructions": [
            "Tell the Manager what you need — it will find the right specialist",
            "The Manager creates cases and assigns agents automatically",
            "It tracks progress across all your cases",
            "It never does domain work itself — it delegates to specialists",
        ],
        "connections": [],
    },
    {
        "name": "Legal Agent",
        "slug": "legal",
        "description": "Drafts NDAs, privacy policies, terms of service, founder agreements, and other legal documents for startups.",
        "agent_type": "platform",
        "category": "Legal",
        "icon": "Scale",
        "color": "#60a5fa",
        "capabilities": [
            "NDA drafting",
            "Privacy policy",
            "Terms of service",
            "Founder agreements",
            "Consulting agreements",
            "Offer letters",
        ],
        "instructions": [
            "Asks clarifying questions before drafting any document",
            "Drafts in clean, readable format with proper legal structure",
            "Explains key clauses in plain language",
            "Creates tasks for next steps (review, sign, file)",
            "Always includes a disclaimer to consult a licensed attorney",
        ],
        "connections": [],
    },
    {
        "name": "Grant Finder",
        "slug": "grant-finder",
        "description": "Finds government grants, startup schemes, cloud credits, and funding programs matching your startup profile. Helps you apply.",
        "agent_type": "platform",
        "category": "Fundraising",
        "icon": "Landmark",
        "color": "#34d399",
        "capabilities": [
            "Startup India schemes",
            "DPIIT recognition",
            "State grants",
            "Cloud credits (AWS/GCP/Azure)",
            "Sector-specific grants",
            "Application planning",
        ],
        "instructions": [
            "Starts by understanding your startup: sector, stage, location, entity type",
            "Searches a curated database of 10+ grant programs",
            "Presents matching programs with eligibility details and amounts",
            "Creates step-by-step application plans with tasks",
            "Prioritizes by relevance, amount, and ease of application",
        ],
        "connections": [{"name": "Startup India Portal"}, {"name": "DPIIT"}],
    },
]

TEAM_DEFS = [
    {"slug": "legal", "role": "Legal Specialist", "jd": "Drafts NDAs, privacy policies, terms of service, and other legal documents for the startup."},
    {"slug": "grant-finder", "role": "Grant Researcher", "jd": "Finds and helps apply for government grants, startup schemes, and cloud credits."},
]

CASE_DEFS = [
    {
        "name": "NDA for Co-founder",
        "goal": "Draft a mutual NDA between co-founders before equity discussion",
        "icon": "Scale",
        "agent_slugs": ["legal"],
        "issues": [
            {
                "title": "Draft mutual NDA",
                "description": "Create a mutual NDA covering equity discussions, product roadmap, and financials. Indian jurisdiction, 2-year duration.",
                "priority": "high",
                "agent_slug": "legal",
                "acceptance_criteria": [
                    {"text": "Covers equity, product roadmap, and financials", "is_met": False},
                    {"text": "Indian jurisdiction (Indian Contract Act)", "is_met": False},
                    {"text": "2-year confidentiality period", "is_met": False},
                    {"text": "Standard exceptions included", "is_met": False},
                ],
                "comments": [
                    {"role": "user", "content": "I need to draft a mutual NDA between me and my potential co-founder before we discuss equity splits."},
                    {"role": "agent", "agent_slug": "legal", "content": "I can help you draft a mutual NDA. Let me ask a few questions first:\n\n1. **Parties**: What are the full legal names of both parties?\n2. **Jurisdiction**: Which jurisdiction should govern this agreement?\n3. **Duration**: How long should the confidentiality obligations last?\n4. **Scope**: Any specific information you want explicitly covered or excluded?"},
                    {"role": "user", "content": "Both are Indian residents. Jurisdiction India. Duration 2 years. Standard scope — we'll be discussing equity, product roadmap, and financials."},
                    {"role": "agent", "agent_slug": "legal", "content": "Got it. I'll draft a mutual NDA with:\n- Indian jurisdiction (Indian Contract Act)\n- 2-year confidentiality period\n- Covers equity discussions, product roadmap, and financials\n- Standard exceptions: publicly available info, independently developed info, required by law\n\nI'll have the draft ready shortly."},
                ],
            },
            {
                "title": "Review NDA with co-founder",
                "description": "Both parties review the drafted NDA and suggest any amendments.",
                "priority": "medium",
                "acceptance_criteria": [
                    {"text": "Both parties have read the full document", "is_met": False},
                    {"text": "Any amendments agreed upon", "is_met": False},
                ],
            },
            {
                "title": "Sign and execute NDA",
                "description": "Both parties sign the finalized NDA. Keep a copy for records.",
                "priority": "medium",
                "acceptance_criteria": [
                    {"text": "Both signatures obtained", "is_met": False},
                    {"text": "Copies stored securely", "is_met": False},
                ],
            },
        ],
    },
    {
        "name": "Govt Grant Applications",
        "goal": "Find and apply for government grants matching our startup profile",
        "icon": "Landmark",
        "agent_slugs": ["grant-finder"],
        "issues": [
            {
                "title": "Research matching grant programs",
                "description": "Find government grants, startup schemes, and cloud credit programs matching our profile: Tech/AI sector, pre-revenue, Bangalore, Pvt Ltd.",
                "priority": "high",
                "agent_slug": "grant-finder",
                "acceptance_criteria": [
                    {"text": "At least 5 matching programs identified", "is_met": False},
                    {"text": "Eligibility confirmed for each", "is_met": False},
                    {"text": "Application deadlines noted", "is_met": False},
                ],
                "comments": [
                    {"role": "user", "content": "We're a tech startup in Bangalore building an AI platform. We're pre-revenue, incorporated as Pvt Ltd. What grants can we apply for?"},
                    {"role": "agent", "agent_slug": "grant-finder", "content": "Great, let me find the best matching programs for you. Based on your profile:\n\n- **Sector**: Tech / AI\n- **Stage**: Pre-revenue\n- **Location**: Karnataka (Bangalore)\n- **Entity**: Pvt Ltd\n\nDo you have DPIIT Startup Recognition? And is your company less than 2 years old?"},
                ],
            },
            {
                "title": "Get DPIIT Startup Recognition",
                "description": "Apply for DPIIT Startup Recognition to unlock additional government schemes.",
                "priority": "medium",
                "agent_slug": "grant-finder",
                "acceptance_criteria": [
                    {"text": "Application submitted on Startup India portal", "is_met": False},
                    {"text": "Recognition certificate received", "is_met": False},
                ],
            },
            {
                "title": "Apply for AWS Activate credits",
                "description": "Apply for AWS Activate program for cloud credits.",
                "priority": "low",
                "acceptance_criteria": [
                    {"text": "Application submitted", "is_met": False},
                    {"text": "Credits received", "is_met": False},
                ],
            },
        ],
    },
]

STANDALONE_ISSUES = [
    {
        "title": "Set up company email (Google Workspace)",
        "description": "Configure Google Workspace for the team. Set up admin, billing, and create initial user accounts.",
        "priority": "medium",
        "acceptance_criteria": [
            {"text": "Google Workspace account created", "is_met": False},
            {"text": "Domain verified", "is_met": False},
            {"text": "Team email accounts created", "is_met": False},
        ],
    },
    {
        "title": "Design initial pitch deck",
        "description": "Create a 10-slide pitch deck covering problem, solution, market size, business model, traction, team, and ask.",
        "priority": "high",
        "acceptance_criteria": [
            {"text": "Problem/solution slides ready", "is_met": False},
            {"text": "Market size data included", "is_met": False},
            {"text": "Financial projections added", "is_met": False},
            {"text": "Team slide complete", "is_met": False},
        ],
    },
]

# Standalone A2A agents to register (if running locally)
A2A_AGENTS = [
    {"url": "http://localhost:8001", "label": "Legal Expert"},
    {"url": "http://localhost:8002", "label": "Product Expert"},
    {"url": "http://localhost:8003", "label": "Startup Intern"},
]


async def seed():
    async with httpx.AsyncClient(base_url=BASE, timeout=30) as client:
        # Login
        print("Logging in as founder...")
        res = await client.post("/auth/login", json={"email": FOUNDER_EMAIL, "password": FOUNDER_PASSWORD})
        if res.status_code != 200:
            print(f"Login failed: {res.text}")
            print("Make sure seed_profiles.py has been run first!")
            return
        token = res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        print(f"  Logged in as {FOUNDER_EMAIL}")

        # Create agents
        print("\nCreating agents...")
        agent_id_map = {}
        for agent_data in AGENTS:
            slug = agent_data["slug"]
            res = await client.post("/agents/", json=agent_data, headers=headers)
            if res.status_code == 201:
                agent_id_map[slug] = res.json()["id"]
                print(f"  Created: {agent_data['name']}")
            elif res.status_code == 400 and "slug already exists" in res.text.lower():
                res2 = await client.get("/agents/", headers=headers)
                for a in res2.json():
                    if a["slug"] == slug:
                        agent_id_map[slug] = a["id"]
                        await client.put(f"/agents/{a['id']}", json={
                            "category": agent_data.get("category"),
                            "icon": agent_data.get("icon"),
                            "color": agent_data.get("color"),
                            "capabilities": agent_data.get("capabilities"),
                            "instructions": agent_data.get("instructions"),
                            "connections": agent_data.get("connections"),
                        }, headers=headers)
                        print(f"  Updated: {agent_data['name']} (already existed)")
                        break
            else:
                print(f"  ERROR creating {slug}: {res.text}")

        # Register standalone A2A agents (if running)
        print("\nRegistering A2A agents (if running)...")
        for a2a in A2A_AGENTS:
            try:
                res = await client.post("/agents/register", json={"agent_url": a2a["url"]}, headers=headers)
                if res.status_code == 201:
                    registered = res.json()
                    agent_id_map[registered["slug"]] = registered["id"]
                    print(f"  Registered: {a2a['label']} → slug={registered['slug']}")
                elif res.status_code == 502:
                    print(f"  SKIP: {a2a['label']} (not running at {a2a['url']})")
                else:
                    print(f"  SKIP: {a2a['label']} ({res.status_code}: {res.text[:80]})")
            except Exception:
                print(f"  SKIP: {a2a['label']} (connection failed)")

        # Hire agents to team
        print("\nHiring agents to team...")
        for td in TEAM_DEFS:
            agent_id = agent_id_map.get(td["slug"])
            if not agent_id:
                print(f"  SKIP: {td['slug']} (agent not found)")
                continue
            res = await client.post("/team/", json={
                "agent_id": agent_id,
                "role": td["role"],
                "job_description": td["jd"],
            }, headers=headers)
            if res.status_code == 201:
                print(f"  Hired: {td['slug']} as {td['role']}")
            elif res.status_code == 409:
                print(f"  Already hired: {td['slug']}")
            else:
                print(f"  ERROR hiring {td['slug']}: {res.text}")

        # Create cases with issues
        print("\nCreating cases and issues...")
        for case_def in CASE_DEFS:
            case_name = case_def["name"]
            res = await client.post("/cases/", json={
                "name": case_name,
                "goal": case_def["goal"],
                "icon": case_def["icon"],
            }, headers=headers)
            if res.status_code != 201:
                print(f"  ERROR creating case {case_name}: {res.text}")
                continue

            case = res.json()
            case_id = case["id"]
            print(f"  Created case: {case_name} ({case_id})")

            # Add agents to case
            for slug in case_def["agent_slugs"]:
                agent_id = agent_id_map.get(slug)
                if agent_id:
                    r = await client.post(f"/cases/{case_id}/agents/{agent_id}", headers=headers)
                    if r.status_code == 201:
                        print(f"    Added agent: {slug}")
                    else:
                        print(f"    Agent add skipped: {slug} ({r.status_code})")

            # Create issues for this case
            for issue_def in case_def.get("issues", []):
                issue_data = {
                    "title": issue_def["title"],
                    "description": issue_def.get("description"),
                    "case_id": case_id,
                    "priority": issue_def.get("priority", "medium"),
                }
                if issue_def.get("agent_slug"):
                    issue_data["assigned_agent_id"] = agent_id_map.get(issue_def["agent_slug"])
                if issue_def.get("acceptance_criteria"):
                    issue_data["acceptance_criteria"] = issue_def["acceptance_criteria"]

                r = await client.post("/issues/", json=issue_data, headers=headers)
                if r.status_code != 201:
                    print(f"    ERROR creating issue '{issue_def['title']}': {r.text}")
                    continue

                issue = r.json()
                issue_id = issue["id"]
                print(f"    Issue: {issue_def['title']}")

                # Add comments (skip first user message — addComment creates user + agent)
                for comment in issue_def.get("comments", []):
                    if comment["role"] == "user":
                        r = await client.post(f"/issues/{issue_id}/comments", json={
                            "content": comment["content"],
                        }, headers=headers)

            # Create notifications for case
            notif_data = {
                "case_id": case_id,
                "agent_id": agent_id_map.get(case_def["agent_slugs"][0]) if case_def["agent_slugs"] else None,
                "notification_type": "report",
                "priority": "medium",
                "title": f"{case_name} — work started",
                "description": f"Agent is working on {case_name.lower()}.",
            }
            await client.post("/notifications/", json=notif_data, headers=headers)

            # Create feed event for case
            feed_data = {
                "case_id": case_id,
                "agent_id": agent_id_map.get(case_def["agent_slugs"][0]) if case_def["agent_slugs"] else None,
                "event_type": "task_started",
                "title": f"{case_name} case created",
                "description": case_def["goal"],
            }
            await client.post("/feed/", json=feed_data, headers=headers)

        # Create standalone issues
        print("\nCreating standalone issues...")
        for issue_def in STANDALONE_ISSUES:
            issue_data = {
                "title": issue_def["title"],
                "description": issue_def.get("description"),
                "priority": issue_def.get("priority", "medium"),
            }
            if issue_def.get("acceptance_criteria"):
                issue_data["acceptance_criteria"] = issue_def["acceptance_criteria"]

            r = await client.post("/issues/", json=issue_data, headers=headers)
            if r.status_code == 201:
                print(f"  Created: {issue_def['title']}")
            else:
                print(f"  ERROR: {r.text}")

        print("\n✅ Seeding complete!")
        print(f"Login with: {FOUNDER_EMAIL} / {FOUNDER_PASSWORD}")


if __name__ == "__main__":
    asyncio.run(seed())
