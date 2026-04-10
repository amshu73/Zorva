from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import Worker
from schemas import APIResponse, FCMTokenUpdate, LoginOTPVerify, WorkerLogin, WorkerPublic, WorkerRegister
from services.analytics import fetch_latest_gigscore
from services.auth import create_access_token, hash_password, verify_password
from services.common import error_response, success_response
from services.dependencies import get_current_worker
from services.otp import create_login_otp_session, sync_worker_identity, verify_login_otp_session


router = APIRouter(tags=["auth"])


@router.post("/register", response_model=APIResponse)
async def register(payload: WorkerRegister, db: AsyncSession = Depends(get_db)):
    normalized_phone = payload.phone if payload.phone.startswith("+91") else f"+91-{payload.phone[-10:]}"
    existing = await db.execute(select(Worker).where((Worker.phone == normalized_phone) | (Worker.email == payload.email)))
    if existing.scalar_one_or_none():
        raise error_response("Worker already exists with this phone or email")
    worker = Worker(
        name=payload.name,
        phone=normalized_phone,
        email=payload.email,
        password_hash=hash_password(payload.password),
        platforms=payload.platforms,
    )
    db.add(worker)
    await db.commit()
    await db.refresh(worker)
    sync_worker_identity(worker)
    token = create_access_token(worker.id)
    return success_response(
        {"token": token, "worker_id": str(worker.id), "name": worker.name},
        "Registration successful",
    )


@router.post("/login", response_model=APIResponse)
async def login(payload: WorkerLogin, db: AsyncSession = Depends(get_db)):
    normalized_phone = payload.phone if payload.phone.startswith("+91") else f"+91-{payload.phone[-10:]}"
    result = await db.execute(select(Worker).where(Worker.phone == normalized_phone))
    worker = result.scalar_one_or_none()
    if not worker or not verify_password(payload.password, worker.password_hash):
        raise error_response("Invalid phone or password", code=401)
    otp_session = create_login_otp_session(worker)
    return success_response(
        {
            "request_id": otp_session["request_id"],
            "requires_otp": True,
            "delivery_channel": otp_session["channel"],
            "destination_masked": otp_session["destination_masked"],
            "delivery_provider": otp_session["delivery_provider"],
            "debug_otp": otp_session.get("debug_otp"),
        },
        "OTP sent successfully",
    )


@router.post("/verify-login-otp", response_model=APIResponse)
async def verify_login_otp(payload: LoginOTPVerify, db: AsyncSession = Depends(get_db)):
    otp_record = verify_login_otp_session(payload.request_id, payload.otp_code)
    worker_id = otp_record.get("worker_id")
    if not worker_id:
        raise error_response("OTP session is invalid", code=401)

    result = await db.execute(select(Worker).where(Worker.id == worker_id))
    worker = result.scalar_one_or_none()
    if not worker:
        raise error_response("Worker not found for OTP session", code=404)

    token = create_access_token(worker.id)
    latest_score = await fetch_latest_gigscore(db, worker.id)
    sync_worker_identity(worker, last_login_at=datetime.now(timezone.utc).isoformat())
    return success_response(
        {
            "token": token,
            "worker_id": str(worker.id),
            "name": worker.name,
            "gigscore": latest_score.score if latest_score else 0,
        },
        "Login verified successfully",
    )


@router.get("/me", response_model=APIResponse)
async def me(current_worker: Worker = Depends(get_current_worker)):
    return success_response({"worker": WorkerPublic.model_validate(current_worker).model_dump(mode="json")}, "Profile fetched")


@router.post("/update-fcm-token", response_model=APIResponse)
async def update_fcm_token(
    payload: FCMTokenUpdate,
    current_worker: Worker = Depends(get_current_worker),
    db: AsyncSession = Depends(get_db),
):
    current_worker.fcm_token = payload.fcm_token
    await db.commit()
    sync_worker_identity(current_worker)
    return success_response({"fcm_token": payload.fcm_token}, "FCM token updated")
