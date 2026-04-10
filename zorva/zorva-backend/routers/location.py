from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import Worker, WorkerLocation
from services.common import success_response
from services.dependencies import get_current_worker


router = APIRouter(tags=["location"])


@router.post("/update")
async def update_location(
    payload: dict,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    latitude = payload.get("latitude", 12.9352)
    longitude = payload.get("longitude", 77.6245)
    is_online = payload.get("is_online", True)
    result = await db.execute(select(WorkerLocation).where(WorkerLocation.worker_id == current_worker.id))
    location = result.scalar_one_or_none()
    if not location:
        location = WorkerLocation(worker_id=current_worker.id, latitude=latitude, longitude=longitude, is_online=is_online)
        db.add(location)
    else:
        location.latitude = latitude
        location.longitude = longitude
        location.is_online = is_online
        location.updated_at = datetime.utcnow()
    await db.commit()
    return success_response({"latitude": latitude, "longitude": longitude, "is_online": is_online}, "Location updated")


@router.get("/me")
async def get_my_location(current_worker: Worker = Depends(get_current_worker), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(WorkerLocation).where(WorkerLocation.worker_id == current_worker.id))
    location = result.scalar_one_or_none()
    return success_response(
        {
            "latitude": location.latitude if location else 12.9352,
            "longitude": location.longitude if location else 77.6245,
            "is_online": location.is_online if location else True,
        },
        "Location fetched",
    )
