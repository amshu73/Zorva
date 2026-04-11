from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine

from database import Base


async def create_all_tables(engine: AsyncEngine) -> None:
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
        await _apply_column_migrations(connection)


async def _apply_column_migrations(connection) -> None:
    """
    Safe ALTER TABLE migrations for new columns added to existing models.
    Uses ADD COLUMN IF NOT EXISTS so re-runs are harmless.
    """
    migrations = [
        "ALTER TABLE workers ADD COLUMN IF NOT EXISTS google_id VARCHAR(255) UNIQUE",
        "ALTER TABLE workers ADD COLUMN IF NOT EXISTS gender VARCHAR(30)",
    ]
    for stmt in migrations:
        await connection.execute(text(stmt))
