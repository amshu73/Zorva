from __future__ import annotations

from datetime import date, datetime, timedelta

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from models import (
    CollectiveIssue,
    FamilyNominee,
    GigScoreRecord,
    IncomeRecord,
    InsurancePolicy,
    LegalCase,
    SOSEvent,
    Worker,
    WorkerLocation,
)
from services.auth import hash_password


WORKER_BLUEPRINTS = [
    {"name": "Raju Kumar", "phone": "+91-9876543210", "email": "raju@zorva.app", "platforms": ["swiggy", "ola", "zomato"], "coords": (12.9352, 77.6245)},
    {"name": "Priya Nair", "phone": "+91-9876543211", "email": "priya@zorva.app", "platforms": ["swiggy", "rapido"], "coords": (12.9784, 77.6408)},
    {"name": "Mohan Das", "phone": "+91-9876543212", "email": "mohan@zorva.app", "platforms": ["zomato", "dunzo"], "coords": (12.9116, 77.6389)},
    {"name": "Deepa Rao", "phone": "+91-9876543213", "email": "deepa@zorva.app", "platforms": ["ola", "rapido"], "coords": (12.9698, 77.7499)},
    {"name": "Suresh Babu", "phone": "+91-9876543214", "email": "suresh@zorva.app", "platforms": ["swiggy", "zomato"], "coords": (12.8399, 77.6770)},
]


async def seed_demo_data(db: AsyncSession) -> None:
    existing = await db.execute(select(Worker).limit(1))
    if existing.scalar_one_or_none():
        return

    workers: list[Worker] = []
    for blueprint in WORKER_BLUEPRINTS:
        worker = Worker(
            name=blueprint["name"],
            phone=blueprint["phone"],
            email=blueprint["email"],
            password_hash=hash_password("raju123" if blueprint["name"] == "Raju Kumar" else "worker123"),
            platforms=blueprint["platforms"],
            created_at=datetime.utcnow() - timedelta(days=180),
            is_active=True,
        )
        db.add(worker)
        workers.append(worker)
    await db.commit()
    for worker in workers:
        await db.refresh(worker)

    for worker, blueprint in zip(workers, WORKER_BLUEPRINTS):
        db.add(
            WorkerLocation(
                worker_id=worker.id,
                latitude=blueprint["coords"][0],
                longitude=blueprint["coords"][1],
                is_online=True,
            )
        )
        db.add(
            FamilyNominee(
                worker_id=worker.id,
                name=f"{worker.name.split()[0]}'s Nominee",
                relationship="Spouse" if worker.name == "Raju Kumar" else "Parent",
                phone=worker.phone,
                aadhar_last4="4321",
            )
        )
        db.add(
            InsurancePolicy(
                worker_id=worker.id,
                plan="basic" if worker.name != "Deepa Rao" else "premium",
                status="active",
                premium_per_day=5 if worker.name != "Deepa Rao" else 8,
                accident_cover=100000 if worker.name != "Deepa Rao" else 200000,
                hospitalisation_cover=25000 if worker.name != "Deepa Rao" else 50000,
                income_loss_cover=9000 if worker.name != "Deepa Rao" else 15000,
                activated_at=datetime.utcnow() - timedelta(days=15),
                expires_at=datetime.utcnow() + timedelta(days=15),
                razorpay_subscription_id=f"sub_demo_{worker.name.split()[0].lower()}",
            )
        )

    await db.commit()

    platform_amounts = {
        "Raju Kumar": {"swiggy": 8200, "ola": 6100, "zomato": 4100},
        "Priya Nair": {"swiggy": 7600, "rapido": 5200},
        "Mohan Das": {"zomato": 6800, "dunzo": 3900},
        "Deepa Rao": {"ola": 8900, "rapido": 4700},
        "Suresh Babu": {"swiggy": 5900, "zomato": 5100},
    }

    for worker in workers:
        monthly = platform_amounts[worker.name]
        for platform, total in monthly.items():
            days = 22 if platform == "swiggy" else 18 if platform == "ola" else 15
            per_day = round(total / days, 2)
            for day_offset in range(days):
                record_date = date.today() - timedelta(days=day_offset + 1)
                db.add(
                    IncomeRecord(
                        worker_id=worker.id,
                        platform=platform,
                        amount=per_day,
                        date=record_date,
                        hours_worked=round(4 + (day_offset % 4) * 0.75, 2),
                        notes=f"{platform.title()} payout batch",
                    )
                )
        for extra_day in range(30, 91):
            platform = worker.platforms[extra_day % len(worker.platforms)]
            db.add(
                IncomeRecord(
                    worker_id=worker.id,
                    platform=platform,
                    amount=round(280 + (extra_day % 7) * 35, 2),
                    date=date.today() - timedelta(days=extra_day),
                    hours_worked=round(3.5 + (extra_day % 5) * 0.6, 2),
                    notes="Historical payout",
                )
            )
    await db.commit()

    target_scores = {"Raju Kumar": 724, "Priya Nair": 688, "Mohan Das": 641, "Deepa Rao": 702, "Suresh Babu": 615}
    for worker in workers:
        for month_back in range(5, -1, -1):
            base = target_scores[worker.name] - (month_back * 8)
            db.add(
                GigScoreRecord(
                    worker_id=worker.id,
                    score=base,
                    computed_at=datetime.utcnow() - timedelta(days=month_back * 30),
                    income_consistency=0.76,
                    delivery_record=0.62,
                    insurance_history=0.84,
                    incident_free=0.9,
                    platform_rating=0.88,
                    account_age=0.65,
                    improvement_tips=[
                        "Maintain consistent weekly shifts.",
                        "Keep protection active every month.",
                        "Focus on high demand zones during evenings.",
                    ],
                )
            )
    await db.commit()

    raju = next(worker for worker in workers if worker.name == "Raju Kumar")
    db.add(SOSEvent(worker_id=raju.id, latitude=12.9352, longitude=77.6245, status="resolved", responder_ids=[], resolved_at=datetime.utcnow()))
    db.add(
        LegalCase(
            worker_id=raju.id,
            platform="swiggy",
            case_type="deactivation_appeal",
            description="Temporary deactivation due to low rating dispute.",
            appeal_letter="Sample appeal stored for demo.",
            status="resolved",
        )
    )
    db.add(
        CollectiveIssue(
            platform="swiggy",
            issue_type="fuel-costs",
            description="Delivery partners need fuel-linked incentive revision in Bengaluru.",
            reporter_count=23,
            signatures=[raju.id],
            status="active",
        )
    )
    await db.commit()


async def reset_demo_data(db: AsyncSession) -> None:
    for model in [CollectiveIssue, LegalCase, SOSEvent, GigScoreRecord, IncomeRecord, InsurancePolicy, FamilyNominee, WorkerLocation, Worker]:
        await db.execute(delete(model))
    await db.commit()
    await seed_demo_data(db)
