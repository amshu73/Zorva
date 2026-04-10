from datetime import datetime, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import InsuranceClaim, InsurancePolicy, Worker
from schemas import CoverageCheckRequest, InsuranceActivateRequest, InsuranceClaimRequest
from services.common import error_response, success_response
from services.dependencies import get_current_worker
from services.razorpay_service import create_subscription
from services.whatsapp import send_whatsapp_message


router = APIRouter(tags=["insurance"])

PLANS = {
    "basic": {
        "premium_per_day": 5,
        "monthly": 150,
        "accident_cover": 100000,
        "hospitalisation_cover": 25000,
        "income_loss_cover": 300 * 30,
    },
    "premium": {
        "premium_per_day": 8,
        "monthly": 240,
        "accident_cover": 200000,
        "hospitalisation_cover": 50000,
        "income_loss_cover": 500 * 30,
    },
}

# Partner Insurance Products with Real Offers
PARTNER_PRODUCTS = [
    {
        "id": "zorva_basic",
        "name": "Zorva Basic Shield",
        "provider": "Zorva",
        "coverage_amount": 100000,
        "monthly_premium": 149,
        "description": "Essential protection for gig workers",
        "features": ["Accident cover: ₹1,00,000", "Daily hospitalization allowance", "24/7 claim support"],
        "redirect_url": "https://zorva.app/insurance/basic",
        "partner": "Zorva"
    },
    {
        "id": "icici_accident",
        "name": "ICICI Personal Accident",
        "provider": "ICICI Lombard",
        "coverage_amount": 500000,
        "monthly_premium": 99,
        "description": "Comprehensive accident protection",
        "features": ["Accidental death: ₹5,00,000", "Permanent disability: ₹2,50,000", "Weekly indemnity"],
        "redirect_url": "https://www.icicilombard.com/personal-accident-insurance",
        "partner": "ICICI Lombard"
    },
    {
        "id": "apollo_health",
        "name": "Apollo Health Plus",
        "provider": "Apollo Health",
        "coverage_amount": 300000,
        "monthly_premium": 249,
        "description": "Health insurance for gig workers",
        "features": ["Hospital coverage: ₹3,00,000", "Daily allowance: ₹500", "Pre/post hospitalization: 30 days"],
        "redirect_url": "https://www.apollohealth.co.in/gig-worker-health",
        "partner": "Apollo Health"
    },
    {
        "id": "united_income",
        "name": "United Income Protection",
        "provider": "United Insurance",
        "coverage_amount": 150000,
        "monthly_premium": 199,
        "description": "Income protection insurance",
        "features": ["Income loss cover: ₹1,50,000", "Injury benefits", "24/7 claim settlement"],
        "redirect_url": "https://www.unitedinsurance.com/income-protection",
        "partner": "United Insurance"
    },
    {
        "id": "edelweiss_term",
        "name": "Edelweiss Term Life Plus",
        "provider": "Edelweiss",
        "coverage_amount": 250000,
        "monthly_premium": 129,
        "description": "Affordable life insurance",
        "features": ["Term life cover: ₹2,50,000", "Accidental benefit: +50%", "Online approvals"],
        "redirect_url": "https://www.edelweiss.in/life-insurance/term-life",
        "partner": "Edelweiss"
    },
    {
        "id": "bima_gig",
        "name": "Bima Gig Worker Plan",
        "provider": "Bima",
        "coverage_amount": 200000,
        "monthly_premium": 79,
        "description": "Specialized plan for gig workers",
        "features": ["Accident & hospitalization", "Flexible coverage", "Claim within 24 hours"],
        "redirect_url": "https://www.bima.co/gig-worker-insurance",
        "partner": "Bima"
    }
]


def _claim_timeline(claim: InsuranceClaim) -> list[dict]:
    return [
        {"status": "submitted", "at": claim.created_at.isoformat(), "detail": "Claim received by Zorva Shield"},
        {"status": "under_review", "at": claim.created_at.isoformat(), "detail": "Docs and incident details under review"},
        {"status": claim.status, "at": claim.created_at.isoformat(), "detail": "Current claim status"},
    ]


@router.get("/products")
async def get_products(current_worker: Worker = Depends(get_current_worker)):
    """Get available insurance partner products with redirect URLs"""
    return success_response(
        {
            "products": PARTNER_PRODUCTS,
            "count": len(PARTNER_PRODUCTS),
            "message": "Partner insurance products loaded successfully"
        },
        "Insurance products fetched"
    )


@router.post("/activate")
async def activate(
    payload: InsuranceActivateRequest,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    plan = PLANS.get(payload.plan.lower())
    if not plan:
        raise error_response("Unsupported insurance plan")
    existing_result = await db.execute(
        select(InsurancePolicy)
        .where(InsurancePolicy.worker_id == current_worker.id, InsurancePolicy.status == "active")
        .order_by(desc(InsurancePolicy.activated_at))
        .limit(1)
    )
    existing_policy = existing_result.scalar_one_or_none()
    if existing_policy and existing_policy.expires_at > datetime.utcnow():
        return success_response(
            {
                "policy_id": str(existing_policy.id),
                "coverage_details": {
                    "plan": existing_policy.plan,
                    "premium_per_day": existing_policy.premium_per_day,
                    "accident_cover": existing_policy.accident_cover,
                    "hospitalisation_cover": existing_policy.hospitalisation_cover,
                    "income_loss_cover": existing_policy.income_loss_cover,
                },
                "next_billing": existing_policy.expires_at.isoformat(),
            },
            "Insurance already active",
        )
    subscription = create_subscription(payload.plan.lower(), plan["monthly"], current_worker.name)
    policy = InsurancePolicy(
        worker_id=current_worker.id,
        plan=payload.plan.lower(),
        status="active",
        premium_per_day=plan["premium_per_day"],
        accident_cover=plan["accident_cover"],
        hospitalisation_cover=plan["hospitalisation_cover"],
        income_loss_cover=plan["income_loss_cover"],
        activated_at=datetime.utcnow(),
        expires_at=datetime.utcnow() + timedelta(days=30),
        razorpay_subscription_id=subscription["subscription_id"],
    )
    db.add(policy)
    await db.commit()
    await db.refresh(policy)
    send_whatsapp_message(
        current_worker.phone.replace("-", ""),
        f"Zorva Shield activated: {payload.plan.title()} plan now protects you across all platforms.",
    )
    return success_response(
        {
            "policy_id": str(policy.id),
            "coverage_details": {
                "plan": policy.plan,
                "premium_per_day": policy.premium_per_day,
                "accident_cover": policy.accident_cover,
                "hospitalisation_cover": policy.hospitalisation_cover,
                "income_loss_cover": policy.income_loss_cover,
            },
            "next_billing": subscription["next_billing"],
        },
        "Insurance activated successfully",
    )


@router.post("/deactivate")
async def deactivate(current_worker: Worker = Depends(get_current_worker), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(InsurancePolicy)
        .where(InsurancePolicy.worker_id == current_worker.id, InsurancePolicy.status == "active")
        .order_by(desc(InsurancePolicy.activated_at))
        .limit(1)
    )
    policy_record = result.scalar_one_or_none()
    if not policy_record:
        raise error_response("No active insurance policy found", code=404)
    policy_record.status = "inactive"
    policy_record.expires_at = datetime.utcnow()
    await db.commit()
    return success_response(
        {
            "policy_id": str(policy_record.id),
            "status": policy_record.status,
            "expires_at": policy_record.expires_at.isoformat(),
        },
        "Insurance deactivated",
    )


@router.get("/policy")
async def policy(current_worker: Worker = Depends(get_current_worker), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(InsurancePolicy)
        .where(InsurancePolicy.worker_id == current_worker.id)
        .order_by(desc(InsurancePolicy.activated_at))
        .limit(1)
    )
    policy_record = result.scalar_one_or_none()
    if not policy_record:
        raise error_response("No insurance policy found", code=404)
    claims_result = await db.execute(
        select(InsuranceClaim).where(InsuranceClaim.worker_id == current_worker.id).order_by(desc(InsuranceClaim.created_at))
    )
    claims = claims_result.scalars().all()
    return success_response(
        {
            "id": str(policy_record.id),
            "plan": policy_record.plan,
            "status": policy_record.status,
            "premium_per_day": policy_record.premium_per_day,
            "accident_cover": policy_record.accident_cover,
            "hospitalisation_cover": policy_record.hospitalisation_cover,
            "income_loss_cover": policy_record.income_loss_cover,
            "activated_at": policy_record.activated_at.isoformat(),
            "expires_at": policy_record.expires_at.isoformat(),
            "claims": [
                {
                    "id": str(claim.id),
                    "claim_type": claim.claim_type,
                    "amount_claimed": claim.amount_claimed,
                    "status": claim.status,
                    "created_at": claim.created_at.isoformat(),
                }
                for claim in claims
            ],
        },
        "Insurance policy fetched",
    )


@router.post("/claim/initiate")
async def initiate_claim(
    payload: InsuranceClaimRequest,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(InsurancePolicy)
        .where(InsurancePolicy.worker_id == current_worker.id, InsurancePolicy.status == "active")
        .order_by(desc(InsurancePolicy.activated_at))
        .limit(1)
    )
    policy_record = result.scalar_one_or_none()
    if not policy_record:
        raise error_response("Active insurance policy required to file a claim", code=400)
    claim = InsuranceClaim(
        policy_id=policy_record.id,
        worker_id=current_worker.id,
        claim_type=payload.claim_type,
        description=payload.description,
        incident_date=payload.incident_date,
        amount_claimed=payload.amount_claimed,
        amount_approved=None,
        status="under_review",
    )
    db.add(claim)
    await db.commit()
    await db.refresh(claim)
    send_whatsapp_message(
        current_worker.phone.replace("-", ""),
        f"Claim #{claim.id} received. Expected resolution: 3 days.",
    )
    return success_response(
        {
            "claim_id": str(claim.id),
            "status": claim.status,
            "steps_to_follow": [
                "Keep hospital or incident proof ready.",
                "A Zorva reviewer may call within 24 hours.",
                "Payout decision is targeted within 3 days.",
            ],
        },
        "Insurance claim submitted",
    )


@router.get("/claim/status/{claim_id}")
async def claim_status(claim_id: str, current_worker: Worker = Depends(get_current_worker), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(InsuranceClaim).where(InsuranceClaim.id == claim_id, InsuranceClaim.worker_id == current_worker.id))
    claim = result.scalar_one_or_none()
    if not claim:
        raise error_response("Claim not found", code=404)
    return success_response(
        {
            "claim_id": str(claim.id),
            "status": claim.status,
            "amount_claimed": claim.amount_claimed,
            "amount_approved": claim.amount_approved,
            "timeline": _claim_timeline(claim),
        },
        "Claim status fetched",
    )


@router.post("/coverage-check")
async def coverage_check(
    payload: CoverageCheckRequest,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(InsurancePolicy)
        .where(
            InsurancePolicy.worker_id == current_worker.id,
            InsurancePolicy.status == "active",
            InsurancePolicy.activated_at <= payload.timestamp,
            InsurancePolicy.expires_at >= payload.timestamp,
        )
        .order_by(desc(InsurancePolicy.activated_at))
        .limit(1)
    )
    policy_record = result.scalar_one_or_none()
    return success_response(
        {
            "covered": policy_record is not None,
            "platform": payload.platform,
            "all_platforms_covered": policy_record is not None,
            "policy_id": str(policy_record.id) if policy_record else None,
        },
        "Coverage check complete",
    )
