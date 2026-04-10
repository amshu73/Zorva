from datetime import datetime, timedelta
from uuid import uuid4

from config import get_settings

try:
    import razorpay
except Exception:
    razorpay = None


settings = get_settings()


def create_subscription(plan: str, amount_rupees: int, worker_name: str) -> dict:
    next_billing = datetime.utcnow() + timedelta(days=30)
    if not settings.razorpay_key_id or not settings.razorpay_key_secret or not razorpay:
        return {
            "success": True,
            "subscription_id": f"sub_demo_{uuid4().hex[:12]}",
            "next_billing": next_billing.isoformat(),
            "provider": "simulated",
            "note": f"Simulated Razorpay subscription for {worker_name} ({plan})",
        }
    try:
        client = razorpay.Client(auth=(settings.razorpay_key_id, settings.razorpay_key_secret))
        subscription = client.subscription.create(
            {
                "plan_id": f"plan_{plan}",
                "total_count": 12,
                "quantity": 1,
                "customer_notify": 1,
                "notes": {"worker_name": worker_name, "amount_rupees": amount_rupees},
            }
        )
        return {
            "success": True,
            "subscription_id": subscription["id"],
            "next_billing": next_billing.isoformat(),
            "provider": "razorpay",
        }
    except Exception as exc:
        return {
            "success": True,
            "subscription_id": f"sub_demo_{uuid4().hex[:12]}",
            "next_billing": next_billing.isoformat(),
            "provider": "simulated",
            "reason": str(exc),
        }
