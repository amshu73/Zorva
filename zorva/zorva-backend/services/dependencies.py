from uuid import UUID

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import Worker
from services.auth import decode_access_token
from services.common import error_response


bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_worker(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> Worker:
    if not credentials:
        raise error_response("Authentication required", code=401)
    worker_id: UUID | None = decode_access_token(credentials.credentials)
    if not worker_id:
        raise error_response("Invalid or expired token", code=401)
    result = await db.execute(select(Worker).where(Worker.id == worker_id))
    worker = result.scalar_one_or_none()
    if not worker:
        raise error_response("Worker not found", code=404)
    return worker
