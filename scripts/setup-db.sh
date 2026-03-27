#!/usr/bin/env bash
set -e

DB_NAME="${1:-lifecoach}"
DB_USER="${DB_USER:-postgres}"

echo "Creating database '$DB_NAME' ..."
psql -U "$DB_USER" -c "CREATE DATABASE $DB_NAME;" 2>/dev/null || echo "  (database already exists)"

echo "Running migrations ..."
alembic upgrade head

echo "Seeding default agents ..."
python3 scripts/seed_agents.py

echo "Done! Database '$DB_NAME' is ready."
