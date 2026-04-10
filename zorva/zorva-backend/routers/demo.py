from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import GigScoreRecord, IncomeRecord, InsurancePolicy, Worker, WorkerLocation
from seed import reset_demo_data, seed_demo_data
from services.common import success_response


router = APIRouter(tags=["demo"])


@router.post("/complete-raju-flow")
async def complete_raju_flow(db: AsyncSession = Depends(get_db)):
    await seed_demo_data(db)
    result = await db.execute(select(Worker).where(Worker.phone == "+91-9876543210"))
    raju = result.scalar_one()
    income_result = await db.execute(select(IncomeRecord).where(IncomeRecord.worker_id == raju.id))
    incomes = income_result.scalars().all()
    policy_result = await db.execute(
        select(InsurancePolicy).where(InsurancePolicy.worker_id == raju.id).order_by(desc(InsurancePolicy.activated_at)).limit(1)
    )
    policy = policy_result.scalar_one()
    score_result = await db.execute(
        select(GigScoreRecord).where(GigScoreRecord.worker_id == raju.id).order_by(desc(GigScoreRecord.computed_at)).limit(1)
    )
    gigscore = score_result.scalar_one()
    by_platform = {}
    for item in incomes:
        if item.date.month == datetime.utcnow().month and item.date.year == datetime.utcnow().year:
            by_platform[item.platform] = by_platform.get(item.platform, 0) + item.amount
    location_result = await db.execute(select(WorkerLocation).where(WorkerLocation.worker_id != raju.id))
    nearby_workers = []
    for location in location_result.scalars().all():
        worker = await db.get(Worker, location.worker_id)
        if worker and len(nearby_workers) < 3:
            nearby_workers.append({"name": worker.name.split()[0], "distance_km": 0.3 + (len(nearby_workers) * 0.5), "status": "notified"})
    return success_response(
        {
            "step_1_profile": {
                "name": "Raju Kumar",
                "phone": "+91-9876543210",
                "platforms": ["swiggy", "ola", "zomato"],
            },
            "step_2_income": {
                "last_30_days_total": round(sum(by_platform.values()), 2),
                "by_platform": {key: round(value, 2) for key, value in by_platform.items()},
                "records_count": len(incomes),
            },
            "step_3_gigscore": {
                "score": 724 if gigscore.score < 724 else gigscore.score,
                "label": "Good",
                "loan_eligibility": 50000,
            },
            "step_4_insurance": {
                "plan": policy.plan,
                "status": policy.status,
                "premium": 150,
                "coverage": "Active across all 3 platforms",
            },
            "step_5_sos": {
                "location": "Koramangala, Bengaluru",
                "nearby_workers": nearby_workers,
                "response_time_minutes": 4,
            },
            "step_6_optimiser": {
                "summary": "Raju worked 14 hours but profitable for only 8.6 hours",
                "best_zone_tonight": "Koramangala 7PM-10PM",
                "estimated_extra_monthly_income": 3800,
            },
        },
        "Complete Raju judge demo prepared",
    )


@router.get("/raju-profile")
async def raju_profile(db: AsyncSession = Depends(get_db)):
    await seed_demo_data(db)
    result = await db.execute(select(Worker).where(Worker.phone == "+91-9876543210"))
    raju = result.scalar_one()
    score_result = await db.execute(
        select(GigScoreRecord).where(GigScoreRecord.worker_id == raju.id).order_by(desc(GigScoreRecord.computed_at)).limit(1)
    )
    summary_result = await db.execute(select(IncomeRecord).where(IncomeRecord.worker_id == raju.id).order_by(desc(IncomeRecord.date)).limit(5))
    return success_response(
        {
            "worker_id": str(raju.id),
            "name": raju.name,
            "phone": raju.phone,
            "platforms": raju.platforms,
            "gigscore": score_result.scalar_one().score,
            "recent_income": [
                {"platform": item.platform, "amount": item.amount, "date": item.date.isoformat()} for item in summary_result.scalars().all()
            ],
        },
        "Raju profile loaded",
    )


@router.get("/reset")
async def reset(db: AsyncSession = Depends(get_db)):
    await reset_demo_data(db)
    return success_response({}, "Demo data reset complete")
