from fastapi import APIRouter, Depends
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import CollectiveIssue, Worker
from schemas import CollectiveIssueCreate
from services.common import success_response
from services.dependencies import get_current_worker


router = APIRouter(tags=["collective"])


@router.get("/issues")
async def list_issues(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CollectiveIssue).order_by(desc(CollectiveIssue.created_at)))
    issues = result.scalars().all()
    return success_response(
        {
            "items": [
                {
                    "id": str(issue.id),
                    "platform": issue.platform,
                    "issue_type": issue.issue_type,
                    "description": issue.description,
                    "reporter_count": issue.reporter_count,
                    "signatures": [str(item) for item in issue.signatures],
                    "status": issue.status,
                    "created_at": issue.created_at.isoformat(),
                }
                for issue in issues
            ]
        },
        "Collective issues fetched",
    )


@router.post("/issues")
async def create_issue(
    payload: CollectiveIssueCreate,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    issue = CollectiveIssue(
        platform=payload.platform,
        issue_type=payload.issue_type,
        description=payload.description,
        reporter_count=1,
        signatures=[current_worker.id],
        status="active",
    )
    db.add(issue)
    await db.commit()
    await db.refresh(issue)
    return success_response({"id": str(issue.id)}, "Collective issue created")


@router.post("/sign/{issue_id}")
async def sign_issue(issue_id: str, current_worker: Worker = Depends(get_current_worker), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CollectiveIssue).where(CollectiveIssue.id == issue_id))
    issue = result.scalar_one_or_none()
    if not issue:
        return success_response({}, "Issue not found")
    if current_worker.id not in issue.signatures:
        issue.signatures = issue.signatures + [current_worker.id]
        issue.reporter_count += 1
        await db.commit()
    return success_response({"id": str(issue.id), "reporter_count": issue.reporter_count}, "Signature recorded")
