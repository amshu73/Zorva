from collections import defaultdict
from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import and_, desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import IncomeRecord, Worker
from schemas import APIResponse, BankStatementUpload, IncomeEntryCreate, MockScrapeRequest, ScrapeRequest
from services.analytics import income_summary_data, recompute_gigscore_for_worker
from services.common import success_response
from services.dependencies import get_current_worker
from services.scraper import SUPPORTED_PLATFORMS, parse_earnings_html, scrape_mock_platform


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


@router.post("/scrape", response_model=APIResponse)
async def scrape_income(
    payload: ScrapeRequest,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    """Parse raw HTML from a gig platform earnings page and optionally save today's earnings."""
    if len(payload.html_content) > 2_000_000:  # 2 MB guard
        raise HTTPException(status_code=413, detail="HTML content too large (max 2 MB)")

    result = parse_earnings_html(payload.html_content, platform_override=payload.platform)

    saved_record_id = None
    if payload.save and result["earnings"]["daily"] > 0:
        platform = result["platform"]
        daily_amount = result["earnings"]["daily"]
        record = IncomeRecord(
            worker_id=current_worker.id,
            platform=platform,
            amount=daily_amount,
            date=date.today(),
            hours_worked=max(1.0, round(daily_amount / 180, 2)),
            notes=f"Imported via earnings screen scrape (partner: {result['partner_id'] or 'unknown'})",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)
        await recompute_gigscore_for_worker(db, current_worker)
        saved_record_id = str(record.id)

    return success_response(
        {**result, "saved_record_id": saved_record_id},
        "Earnings screen parsed successfully",
    )


@router.post("/scrape-mock", response_model=APIResponse)
async def scrape_mock(
    payload: MockScrapeRequest,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    """Parse the demo mock earnings screen for a platform and optionally save today's earnings."""
    platform = payload.platform.lower().strip()
    if platform not in SUPPORTED_PLATFORMS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported platform '{platform}'. Supported: {SUPPORTED_PLATFORMS}",
        )

    try:
        result = scrape_mock_platform(platform)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    saved_record_id = None
    if payload.save and result["earnings"]["daily"] > 0:
        daily_amount = result["earnings"]["daily"]
        record = IncomeRecord(
            worker_id=current_worker.id,
            platform=platform,
            amount=daily_amount,
            date=date.today(),
            hours_worked=max(1.0, round(daily_amount / 180, 2)),
            notes=f"Imported via mock screen scrape ({result['partner_id'] or platform})",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)
        await recompute_gigscore_for_worker(db, current_worker)
        saved_record_id = str(record.id)

    return success_response(
        {**result, "saved_record_id": saved_record_id},
        f"Mock earnings screen for '{platform}' scraped successfully",
    )


@router.get("/scrape/platforms", response_model=APIResponse)
async def list_scrapable_platforms():
    """Return the list of platforms that have mock earnings screens available."""
    return success_response({"platforms": SUPPORTED_PLATFORMS}, "Supported platforms")
