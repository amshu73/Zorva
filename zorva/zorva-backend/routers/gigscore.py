from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import Worker
from services.analytics import (
    fetch_latest_gigscore,
    gigscore_history,
    loan_eligibility_from_score,
    recompute_gigscore_for_worker,
    score_label,
)
from services.common import success_response
from services.dependencies import get_current_worker


router = APIRouter(tags=["gigscore"])


@router.get("/compute")
async def compute(current_worker: Worker = Depends(get_current_worker), db: AsyncSession = Depends(get_db)):
    record = await recompute_gigscore_for_worker(db, current_worker)
    score = record.score
    eligibility = loan_eligibility_from_score(score)
    history = await gigscore_history(db, current_worker.id)
    breakdown = {
        "income_consistency": {"score": round(record.income_consistency * 100), "weight": 30, "value": record.income_consistency},
        "delivery_record": {"score": round(record.delivery_record * 100), "weight": 20, "value": record.delivery_record},
        "insurance_history": {"score": round(record.insurance_history * 100), "weight": 15, "value": record.insurance_history},
        "incident_free": {"score": round(record.incident_free * 100), "weight": 15, "value": record.incident_free},
        "platform_rating": {"score": round(record.platform_rating * 100), "weight": 10, "value": record.platform_rating},
        "account_age": {"score": round(record.account_age * 100), "weight": 10, "value": record.account_age},
    }
    return success_response(
        {
            "score": score,
            "label": score_label(score),
            "breakdown": breakdown,
            "loan_eligibility": eligibility,
            "improvement_tips": record.improvement_tips,
            "history": history,
        },
        "GigScore computed successfully",
    )


@router.get("/loan-eligibility")
async def loan_eligibility(current_worker: Worker = Depends(get_current_worker), db: AsyncSession = Depends(get_db)):
    latest = await fetch_latest_gigscore(db, current_worker.id)
    score = latest.score if latest else 0
    eligibility = loan_eligibility_from_score(score)
    if not eligibility["eligible"]:
        eligibility["improvement_tips"] = latest.improvement_tips if latest else [
            "Stabilise weekly income across at least two platforms.",
            "Keep insurance active for a full month.",
            "Avoid fatigue-heavy late night work patterns.",
        ]
    return success_response({"score": score, **eligibility}, "Loan eligibility evaluated")
