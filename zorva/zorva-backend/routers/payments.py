from fastapi import APIRouter, Depends

from models import Worker
from services.common import success_response
from services.dependencies import get_current_worker


router = APIRouter(tags=["payments"])


@router.get("/summary")
async def payment_summary(current_worker: Worker = Depends(get_current_worker)):
    return success_response(
        {
            "worker_id": str(current_worker.id),
            "status": "demo_active",
            "last_payment": {"amount": 150, "method": "Razorpay Test Mode", "status": "success"},
        },
        "Payment summary fetched",
    )
