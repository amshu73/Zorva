from __future__ import annotations

from collections import defaultdict
from datetime import date, datetime, timedelta
from statistics import mean, pstdev

from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models import GigScoreRecord, IncomeRecord, InsurancePolicy, Worker
from services.common import serialize_datetime
from ml.gigscore_model import compute_gigscore


async def fetch_income_records(db: AsyncSession, worker_id) -> list[IncomeRecord]:
    result = await db.execute(select(IncomeRecord).where(IncomeRecord.worker_id == worker_id).order_by(IncomeRecord.date))
    return list(result.scalars().all())


async def fetch_latest_gigscore(db: AsyncSession, worker_id):
    result = await db.execute(
        select(GigScoreRecord).where(GigScoreRecord.worker_id == worker_id).order_by(desc(GigScoreRecord.computed_at)).limit(1)
    )
    return result.scalar_one_or_none()


async def fetch_active_policy(db: AsyncSession, worker_id):
    now = datetime.utcnow()
    result = await db.execute(
        select(InsurancePolicy)
        .where(InsurancePolicy.worker_id == worker_id, InsurancePolicy.status == "active", InsurancePolicy.expires_at >= now)
        .order_by(desc(InsurancePolicy.activated_at))
        .limit(1)
    )
    return result.scalar_one_or_none()


def build_worker_metrics(worker: Worker, incomes: list[IncomeRecord], policy: InsurancePolicy | None) -> dict:
    now = datetime.utcnow().date()
    monthly_totals = defaultdict(float)
    total_deliveries = 0
    ratings_seed = {
        "swiggy": 4.6,
        "ola": 4.4,
        "zomato": 4.5,
        "dunzo": 4.2,
        "rapido": 4.3,
    }
    for record in incomes:
        monthly_totals[record.date.strftime("%Y-%m")] += record.amount
        total_deliveries += max(1, int(record.amount / 120))
    monthly_values = list(monthly_totals.values())
    average_income = mean(monthly_values) if monthly_values else 0.0
    std_income = pstdev(monthly_values) if len(monthly_values) > 1 else 0.0
    if monthly_values:
        baseline_consistency = max(0.0, min(1.0, 1 - (std_income / max(average_income, 1.0))))
        history_depth = min(1.0, len(monthly_values) / 3)
        income_consistency = max(0.15, baseline_consistency * (0.35 + (0.65 * history_depth)))
    else:
        income_consistency = 0.15
    delivery_record = max(0.2, min(1.0, total_deliveries / 600)) if incomes else 0.0
    insurance_history = 0.9 if policy and policy.status == "active" else 0.1
    incident_free = min(0.95, 0.55 + (min(len(incomes), 120) / 300)) if incomes else 0.55
    platform_rating = (mean([ratings_seed.get(platform, 4.2) for platform in worker.platforms]) / 5) if worker.platforms else 0.5
    account_age_days = (now - worker.created_at.date()).days
    account_age = max(0.0, min(1.0, account_age_days / 365))
    return {
        "income_consistency": income_consistency,
        "delivery_record": delivery_record,
        "insurance_history": insurance_history,
        "incident_free": incident_free,
        "platform_rating": platform_rating,
        "account_age": account_age,
    }


def loan_eligibility_from_score(score: int) -> dict:
    partner_banks = [
        "Axis Bank",
        "IDFC First Bank",
        "Fincare Small Finance Bank",
        "Kreditbee",
        "MoneyTap",
        "FlexSalary",
    ]
    if score > 700:
        return {"eligible": True, "max_amount": 100000, "partner_banks": partner_banks}
    if score >= 500:
        return {"eligible": True, "max_amount": 50000, "partner_banks": partner_banks}
    if score >= 300:
        return {"eligible": True, "max_amount": 20000, "partner_banks": partner_banks}
    return {"eligible": False, "max_amount": 0, "partner_banks": partner_banks}


def score_label(score: int) -> str:
    if score <= 300:
        return "Poor"
    if score <= 600:
        return "Fair"
    if score <= 750:
        return "Good"
    return "Excellent"


async def recompute_gigscore_for_worker(db: AsyncSession, worker: Worker) -> GigScoreRecord:
    incomes = await fetch_income_records(db, worker.id)
    policy = await fetch_active_policy(db, worker.id)
    metrics = build_worker_metrics(worker, incomes, policy)
    result = compute_gigscore(metrics)
    tips = generate_improvement_tips(result)

    record = GigScoreRecord(
        worker_id=worker.id,
        score=result["score"],
        income_consistency=result["income_consistency"],
        delivery_record=result["delivery_record"],
        insurance_history=result["insurance_history"],
        incident_free=result["incident_free"],
        platform_rating=result["platform_rating"],
        account_age=result["account_age"],
        improvement_tips=tips,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return record


def generate_improvement_tips(metrics: dict) -> list[str]:
    ordered = sorted(
        [
            ("income_consistency", metrics.get("income_consistency", 0)),
            ("delivery_record", metrics.get("delivery_record", 0)),
            ("insurance_history", metrics.get("insurance_history", 0)),
            ("incident_free", metrics.get("incident_free", 0)),
            ("platform_rating", metrics.get("platform_rating", 0)),
            ("account_age", metrics.get("account_age", 0)),
        ],
        key=lambda item: item[1],
    )
    tips_map = {
        "income_consistency": "Work across your top 2 demand windows consistently to stabilise weekly cash flow.",
        "delivery_record": "Accept more profitable short routes during peak windows to improve your completion strength.",
        "insurance_history": "Keep Zorva protection active every month to strengthen trust signals for lenders.",
        "incident_free": "Avoid late-night fatigue hours and maintain safer route selection to keep your record clean.",
        "platform_rating": "Prioritise on-time pickups and customer communication to lift your ratings.",
        "account_age": "Keep your profile active and use Zorva weekly so your verified work history compounds.",
    }
    return [tips_map[key] for key, _ in ordered[:3]]


async def gigscore_history(db: AsyncSession, worker_id) -> list[dict]:
    six_months_ago = datetime.utcnow() - timedelta(days=180)
    result = await db.execute(
        select(GigScoreRecord)
        .where(GigScoreRecord.worker_id == worker_id, GigScoreRecord.computed_at >= six_months_ago)
        .order_by(GigScoreRecord.computed_at)
    )
    records = list(result.scalars().all())
    return [{"date": serialize_datetime(item.computed_at), "score": item.score} for item in records]


async def income_summary_data(db: AsyncSession, worker_id) -> dict:
    today = date.today()
    month_start = today.replace(day=1)
    last_month_end = month_start - timedelta(days=1)
    last_month_start = last_month_end.replace(day=1)
    records = await fetch_income_records(db, worker_id)
    this_month_records = [item for item in records if item.date >= month_start]
    last_month_records = [item for item in records if last_month_start <= item.date <= last_month_end]
    total_this_month = sum(item.amount for item in this_month_records)
    total_last_month = sum(item.amount for item in last_month_records)
    if total_last_month:
        change_percent = ((total_this_month - total_last_month) / total_last_month * 100)
    elif total_this_month:
        change_percent = 100.0
    else:
        change_percent = 0.0
    by_platform = defaultdict(float)
    for item in this_month_records:
        by_platform[item.platform] += item.amount
    daily_chart = []
    for offset in range(29, -1, -1):
        target_day = today - timedelta(days=offset)
        amount = sum(item.amount for item in records if item.date == target_day)
        daily_chart.append({"date": target_day.isoformat(), "amount": round(amount, 2)})
    total_hours = sum(item.hours_worked for item in this_month_records)
    hourly_average = total_this_month / total_hours if total_hours else 0.0
    day_totals = defaultdict(float)
    for item in this_month_records:
        day_totals[item.date.strftime("%A")] += item.amount
    best_day = max(day_totals.items(), key=lambda item: item[1])[0] if day_totals else "Start logging income"
    return {
        "total_this_month": round(total_this_month, 2),
        "total_last_month": round(total_last_month, 2),
        "change_percent": round(change_percent, 2),
        "by_platform": {key: round(value, 2) for key, value in by_platform.items()},
        "daily_chart": daily_chart,
        "hourly_average": round(hourly_average, 2),
        "best_day": best_day,
        "total_hours_this_month": round(total_hours, 2),
    }
