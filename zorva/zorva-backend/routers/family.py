from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import FamilyNominee, Worker
from schemas import FamilyNomineeCreate
from services.common import success_response
from services.dependencies import get_current_worker


router = APIRouter(tags=["family"])


@router.get("/nominees")
async def nominees(current_worker: Worker = Depends(get_current_worker), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(FamilyNominee).where(FamilyNominee.worker_id == current_worker.id))
    nominees_list = result.scalars().all()
    return success_response(
        {
            "items": [
                {
                    "id": str(item.id),
                    "name": item.name,
                    "relationship": item.relationship,
                    "phone": item.phone,
                    "aadhar_last4": item.aadhar_last4,
                }
                for item in nominees_list
            ]
        },
        "Family nominees fetched",
    )


@router.post("/nominees")
async def add_nominee(
    payload: FamilyNomineeCreate,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    nominee = FamilyNominee(
        worker_id=current_worker.id,
        name=payload.name,
        relationship=payload.relationship,
        phone=payload.phone,
        aadhar_last4=payload.aadhar_last4,
    )
    db.add(nominee)
    await db.commit()
    await db.refresh(nominee)
    return success_response({"id": str(nominee.id)}, "Family nominee added")
