from fastapi import APIRouter

from schemas import FatigueRequest
from services.common import success_response
from services.fatigue import assess_fatigue


router = APIRouter(tags=["fatigue"])


@router.post("/update")
async def update(payload: FatigueRequest):
    return success_response(assess_fatigue(payload.hours_worked_today, payload.current_hour, payload.acceptance_rate), "Fatigue updated")
