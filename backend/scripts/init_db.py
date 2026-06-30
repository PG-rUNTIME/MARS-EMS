#!/usr/bin/env python3
"""
init_db.py — Create all tables and run seed data.

Usage:
    python scripts/init_db.py

Requires DATABASE_URL to be set (via .env or environment).

Strategy for raw SQL (extensions/enums/triggers):
  asyncpg cannot execute multi-statement SQL in a single call.
  We split on ';' and execute each statement individually.
"""
import asyncio
import os
import re
import sys

# Allow running from repo root or backend/
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from app.config import get_settings
from app.database import Base

# Import all models so they register with Base.metadata
import app.models.user        # noqa: F401
import app.models.ambulance   # noqa: F401
import app.models.incident    # noqa: F401
import app.models.crew        # noqa: F401
import app.models.assignment  # noqa: F401
import app.models.gps_tracking  # noqa: F401
import app.models.escalation    # noqa: F401
import app.models.hospital      # noqa: F401
import app.models.incident_patient  # noqa: F401
import app.models.medical_aid_provider  # noqa: F401
import app.models.claim  # noqa: F401
import app.models.webhook_outbox  # noqa: F401
import app.models.document  # noqa: F401
import app.models.inventory_item  # noqa: F401
import app.models.inventory_event  # noqa: F401


def split_sql(sql: str) -> list[str]:
    """
    Split a SQL file into individual statements for asyncpg.
    Handles $$ dollar-quoted blocks (PL/pgSQL functions) correctly.
    """
    statements = []
    current = []
    in_dollar_quote = False
    dollar_tag = ""
    i = 0
    lines = sql.split("\n")

    for line in lines:
        stripped = line.strip()
        # Skip pure comment lines
        if stripped.startswith("--"):
            continue

        # Detect $$ dollar-quote start/end
        dollar_matches = re.findall(r"\$\$", line)
        if dollar_matches:
            for _ in dollar_matches:
                in_dollar_quote = not in_dollar_quote

        current.append(line)

        # Statement ends at ';' when not inside a dollar-quoted block
        if not in_dollar_quote and stripped.endswith(";"):
            stmt = "\n".join(current).strip()
            if stmt and stmt != ";":
                statements.append(stmt)
            current = []

    # Catch any trailing statement without trailing semicolon
    remaining = "\n".join(current).strip()
    if remaining and remaining != ";":
        statements.append(remaining)

    return [s for s in statements if s.strip()]


async def run_sql_file(engine, path: str):
    """Execute a raw SQL file, statement by statement (asyncpg compatible)."""
    with open(path) as f:
        sql = f.read()

    statements = split_sql(sql)
    async with engine.connect() as conn:
        for stmt in statements:
            try:
                await conn.execute(text(stmt))
            except Exception as e:
                # Log but don't fail on 'already exists' errors
                if "already exists" in str(e) or "duplicate" in str(e).lower():
                    continue
                print(f"  ! SQL warning: {e}")
        await conn.commit()
    print(f"  ✓ Ran {os.path.basename(path)} ({len(statements)} statements)")


async def create_tables(engine):
    """Create all SQLAlchemy-managed tables."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("  ✓ ORM tables created (or already exist)")


async def main():
    settings = get_settings()
    print(f"Connecting to: {settings.database_url[:50]}...")

    engine = create_async_engine(settings.database_url, echo=False)

    migrations_dir = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "migrations", "versions"
    )
    migrations = sorted(
        filename
        for filename in os.listdir(migrations_dir)
        if filename.endswith(".sql")
    )
    print("Running SQL migrations...")
    for filename in migrations:
        path = os.path.join(migrations_dir, filename)
        await run_sql_file(engine, path)

    # 2. Create ORM tables (idempotent — safe to re-run)
    print("Creating ORM tables...")
    await create_tables(engine)

    # 3. Seed data
    print("Seeding data...")
    from scripts.seed_data import seed
    await seed(engine)

    await engine.dispose()
    print("\nDone. Backend is ready.")
    print("Open http://localhost:8000/docs for Swagger UI.")


if __name__ == "__main__":
    asyncio.run(main())
