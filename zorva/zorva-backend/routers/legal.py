from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import LegalCase, Worker
from schemas import LegalAppealRequest, LegalComplaintRequest
from services.common import success_response
from services.dependencies import get_current_worker
from services.openai_service import generate_appeal_letter


router = APIRouter(tags=["legal"])


@router.post("/generate-appeal")
async def generate_appeal(
    payload: LegalAppealRequest,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    generated = generate_appeal_letter(
        current_worker.name,
        payload.platform,
        payload.deactivation_date,
        payload.reason_given,
        payload.worker_statement,
    )
    case = LegalCase(
        worker_id=current_worker.id,
        platform=payload.platform,
        case_type="deactivation_appeal",
        description=payload.worker_statement,
        appeal_letter=generated["content"],
        status="drafted",
    )
    db.add(case)
    await db.commit()
    await db.refresh(case)
    return success_response(
        {
            "letter_id": str(case.id),
            "appeal_letter": case.appeal_letter,
            "recommended_next_steps": [
                "Email the appeal to the platform grievance officer.",
                "Attach screenshots of deactivation messages.",
                "Escalate after 7 working days if there is no response.",
            ],
        },
        "Appeal letter generated",
    )


@router.get("/know-your-rights")
async def know_your_rights():
    rights = [
        {"title": "Right to explanation on deactivation", "law": "Code on Social Security 2020", "description": "You can demand a written basis for platform suspension or deactivation."},
        {"title": "Right to fair treatment", "law": "Equal Remuneration Act", "description": "Platforms should avoid discriminatory or arbitrary treatment affecting your livelihood."},
        {"title": "Right to safe working conditions", "law": "Occupational safety principles", "description": "You can raise concerns over unsafe routes, timings, and conditions."},
        {"title": "Right to social security benefits", "law": "Code on Social Security 2020", "description": "Gig workers are recognised as beneficiaries for social security schemes."},
        {"title": "Right to form unions", "law": "Trade Unions Act 1926", "description": "Workers can organise collectively to negotiate for better outcomes."},
        {"title": "Right against arbitrary pay cuts", "law": "Contract and consumer protection principles", "description": "Unexplained deductions and incentive reversals can be challenged."},
        {"title": "Right to data portability", "law": "DPDP Act 2023", "description": "You can seek copies of personal data and decision-relevant records held about you."},
        {"title": "Right to file labour court complaint", "law": "Labour and consumer redressal routes", "description": "You can escalate unfair platform practices to formal grievance forums."},
    ]
    return success_response({"rights": rights}, "Rights information loaded")


@router.post("/file-complaint")
async def file_complaint(payload: LegalComplaintRequest):
    return success_response(
        {
            "platform": payload.platform,
            "complaint_type": payload.complaint_type,
            "instructions": [
                "Document the issue with screenshots, call logs, and payout records.",
                "File on the Shramik portal and keep the acknowledgement number.",
                "Escalate to the district labour office if no response is received.",
            ],
            "contacts": {
                "Shramik portal": "https://shramik.gov.in",
                "Labour Commissioner": "Use your state labour department helpline for district contacts.",
                "IFAT": "Indian Federation of App-based Transport Workers - support@ifat.in",
                "Consumer Forum": "File online through e-daakhil for deficiency in service and unfair practices.",
            },
        },
        "Complaint guidance generated",
    )
