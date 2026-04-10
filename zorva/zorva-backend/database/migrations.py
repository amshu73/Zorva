from sqlalchemy.ext.asyncio import AsyncEngine

from database import Base


async def create_all_tables(engine: AsyncEngine) -> None:
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
