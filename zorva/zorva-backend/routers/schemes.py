from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import Worker
from services.analytics import income_summary_data
from services.common import success_response
from services.dependencies import get_current_worker
from services.schemes import get_eligible_schemes


router = APIRouter(tags=["schemes"])


@router.get("/eligible")
async def eligible(current_worker: Worker = Depends(get_current_worker), db: AsyncSession = Depends(get_db)):
    summary = await income_summary_data(db, current_worker.id)
    schemes = get_eligible_schemes(
        monthly_income=summary["total_this_month"],
        rural_background="kumar" in current_worker.name.lower(),
        street_vendor=False,
    )
    return success_response({"schemes": schemes}, "Eligible schemes fetched")
