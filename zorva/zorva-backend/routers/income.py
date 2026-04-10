from collections import defaultdict
from datetime import datetime

from fastapi import APIRouter, Depends, Query
from sqlalchemy import and_, desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import IncomeRecord, Worker
from schemas import APIResponse, BankStatementUpload, IncomeEntryCreate
from services.analytics import income_summary_data, recompute_gigscore_for_worker
from services.common import success_response
from services.dependencies import get_current_worker


router = APIRouter(tags=["income"])

PLATFORM_KEYWORDS = {
    "SWIGGY": "swiggy",
    "OLA": "ola",
    "ANI TECHNOLOGIES": "ola",
    "ZOMATO": "zomato",
    "DUNZO": "dunzo",
    "RAPIDO": "rapido",
    "ROPPEN": "rapido",
}


@router.post("/manual-entry", response_model=APIResponse)
async def manual_entry(
    payload: IncomeEntryCreate,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    record = IncomeRecord(
        worker_id=current_worker.id,
        platform=payload.platform.lower(),
        amount=payload.amount,
        date=payload.date,
        hours_worked=payload.hours_worked,
        notes=payload.notes,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)
    await recompute_gigscore_for_worker(db, current_worker)
    return success_response({"record_id": str(record.id)}, "Income recorded and GigScore recomputed")


@router.post("/bank-statement", response_model=APIResponse)
async def bank_statement(
    payload: BankStatementUpload,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    parsed_count = 0
    total_amount = 0.0
    by_platform = defaultdict(float)
    for transaction in payload.transactions:
        description_upper = transaction.description.upper()
        platform = next((mapped for keyword, mapped in PLATFORM_KEYWORDS.items() if keyword in description_upper), None)
        if platform and transaction.type.lower() == "credit" and transaction.amount > 0:
            record = IncomeRecord(
                worker_id=current_worker.id,
                platform=platform,
                amount=transaction.amount,
                date=transaction.date,
                hours_worked=max(1.0, round(transaction.amount / 180, 2)),
                notes=f"Imported from bank statement: {transaction.description}",
            )
            db.add(record)
            parsed_count += 1
            total_amount += transaction.amount
            by_platform[platform] += transaction.amount
    await db.commit()
    if parsed_count:
        await recompute_gigscore_for_worker(db, current_worker)
    return success_response(
        {
            "parsed_count": parsed_count,
            "total_amount": round(total_amount, 2),
            "by_platform": {k: round(v, 2) for k, v in by_platform.items()},
        },
        "Bank statement parsed successfully",
    )


@router.get("/summary", response_model=APIResponse)
async def summary(current_worker: Worker = Depends(get_current_worker), db: AsyncSession = Depends(get_db)):
    data = await income_summary_data(db, current_worker.id)
    return success_response(data, "Income summary ready")


@router.get("/history", response_model=APIResponse)
async def history(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=100),
    platform: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    conditions = [IncomeRecord.worker_id == current_worker.id]
    if platform:
        conditions.append(IncomeRecord.platform == platform.lower())
    if start_date:
        conditions.append(IncomeRecord.date >= datetime.fromisoformat(start_date).date())
    if end_date:
        conditions.append(IncomeRecord.date <= datetime.fromisoformat(end_date).date())

    query = select(IncomeRecord).where(and_(*conditions)).order_by(desc(IncomeRecord.date))
    result = await db.execute(query.offset((page - 1) * limit).limit(limit))
    records = result.scalars().all()
    items = [
        {
            "id": str(record.id),
            "platform": record.platform,
            "amount": record.amount,
            "date": record.date.isoformat(),
            "hours_worked": record.hours_worked,
            "notes": record.notes,
        }
        for record in records
    ]
    return success_response({"page": page, "limit": limit, "items": items}, "Income history fetched")
