from fastapi import APIRouter, Depends
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import GigScoreRecord, IncomeRecord, InsurancePolicy, Worker
from services.common import success_response
from services.dependencies import get_current_worker


router = APIRouter(tags=["worker"])


@router.get("/profile")
async def profile(current_worker: Worker = Depends(get_current_worker), db: AsyncSession = Depends(get_db)):
    income_result = await db.execute(select(IncomeRecord).where(IncomeRecord.worker_id == current_worker.id))
    gigscore_result = await db.execute(
        select(GigScoreRecord).where(GigScoreRecord.worker_id == current_worker.id).order_by(desc(GigScoreRecord.computed_at)).limit(1)
    )
    policy_result = await db.execute(
        select(InsurancePolicy).where(InsurancePolicy.worker_id == current_worker.id).order_by(desc(InsurancePolicy.activated_at)).limit(1)
    )
    incomes = income_result.scalars().all()
    latest_score = gigscore_result.scalar_one_or_none()
    latest_policy = policy_result.scalar_one_or_none()
    return success_response(
        {
            "id": str(current_worker.id),
            "name": current_worker.name,
            "phone": current_worker.phone,
            "email": current_worker.email,
            "platforms": current_worker.platforms,
            "gigscore": latest_score.score if latest_score else 0,
            "active_insurance": latest_policy.status == "active" if latest_policy else False,
            "total_income_records": len(incomes),
        },
        "Worker profile summary fetched",
    )
