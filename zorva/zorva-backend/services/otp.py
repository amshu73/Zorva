from __future__ import annotations

import random
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from config import get_settings
from models import Worker
from services.common import error_response
from services.email_service import send_email
from services.firebase_store import delete_document, get_document, write_document
from services.whatsapp import send_whatsapp_message


settings = get_settings()
OTP_TTL_MINUTES = 10
MAX_OTP_ATTEMPTS = 5


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _generate_otp() -> str:
    return f"{random.randint(0, 999999):06d}"


def _mask_email(email: str) -> str:
    local, _, domain = email.partition("@")
    if len(local) <= 2:
        masked_local = f"{local[:1]}*"
    else:
        masked_local = f"{local[:2]}{'*' * max(2, len(local) - 2)}"
    return f"{masked_local}@{domain}"


def _mask_phone(phone: str) -> str:
    digits = "".join(ch for ch in phone if ch.isdigit())
    if len(digits) < 4:
        return phone
    return f"+**-***{digits[-4:]}"


def _choose_delivery_channel(worker: Worker) -> tuple[str, str]:
    if worker.email:
        return "email", worker.email
    return "phone", worker.phone


def _masked_destination(channel: str, destination: str) -> str:
    return _mask_email(destination) if channel == "email" else _mask_phone(destination)


def sync_worker_identity(worker: Worker, *, last_login_at: str | None = None) -> dict:
    payload = {
        "worker_id": str(worker.id),
        "name": worker.name,
        "phone": worker.phone,
        "email": worker.email,
        "platforms": worker.platforms,
        "fcm_token": worker.fcm_token,
        "created_at": worker.created_at.isoformat(),
        "is_active": worker.is_active,
        "last_login_at": last_login_at,
        "updated_at": _utcnow().isoformat(),
    }
    return write_document(f"workers/{worker.id}", payload)


def create_login_otp_session(worker: Worker) -> dict:
    request_id = str(uuid4())
    otp_code = _generate_otp()
    channel, destination = _choose_delivery_channel(worker)
    expires_at = _utcnow() + timedelta(minutes=OTP_TTL_MINUTES)
    record = {
        "request_id": request_id,
        "worker_id": str(worker.id),
        "phone": worker.phone,
        "channel": channel,
        "destination": destination,
        "masked_destination": _masked_destination(channel, destination),
        "otp_code": otp_code,
        "expires_at": expires_at.isoformat(),
        "attempts": 0,
        "max_attempts": MAX_OTP_ATTEMPTS,
        "created_at": _utcnow().isoformat(),
    }
    storage_result = write_document(f"auth_otps/{request_id}", record)

    if channel == "email":
        otp_body = f"""Your Zorva Login Code: {otp_code}

This code will expire in {OTP_TTL_MINUTES} minutes.

Do not share this code with anyone. If you didn't request this code, please ignore this email.

—
Zorva: Your Gig Economy Companion"""
        
        otp_html = f"""
<html>
<body style="font-family: Arial, sans-serif; color: #333;">
    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #00d4a8;">Zorva Login Code</h2>
        <div style="background-color: #f5f5f5; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0;">
            <div style="font-size: 32px; font-weight: bold; color: #00d4a8; letter-spacing: 2px;">{otp_code}</div>
        </div>
        <p>This code will expire in <strong>{OTP_TTL_MINUTES} minutes</strong>.</p>
        <p style="color: #666; font-size: 12px;">Do not share this code with anyone. If you didn't request this code, please ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #ddd;">
        <p style="color: #999; font-size: 12px;">Zorva: Your Gig Economy Companion</p>
    </div>
</body>
</html>"""
        
        delivery_result = send_email(
            destination,
            "Your Zorva Login Code: " + otp_code,
            otp_body,
            otp_html
        )
    else:
        whatsapp_body = f"""Your Zorva OTP: {otp_code}

Valid for {OTP_TTL_MINUTES} minutes.
Do not share with anyone.

- Zorva Team"""
        
        delivery_result = send_whatsapp_message(
            destination.replace("-", ""),
            whatsapp_body,
        )

    debug_otp = otp_code if settings.environment != "production" or delivery_result.get("provider") == "fallback" else None
    return {
        "request_id": request_id,
        "channel": channel,
        "destination_masked": record["masked_destination"],
        "expires_in_minutes": OTP_TTL_MINUTES,
        "delivery_provider": delivery_result.get("provider", storage_result.get("provider", "fallback")),
        "debug_otp": debug_otp,
    }


def verify_login_otp_session(request_id: str, otp_code: str) -> dict:
    record = get_document(f"auth_otps/{request_id}")
    if not record:
        raise error_response("OTP session expired or not found", code=404)

    expires_at = datetime.fromisoformat(record["expires_at"])
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if _utcnow() > expires_at:
        delete_document(f"auth_otps/{request_id}")
        raise error_response("OTP expired. Please request a fresh code.", code=401)

    attempts = int(record.get("attempts", 0))
    if attempts >= int(record.get("max_attempts", MAX_OTP_ATTEMPTS)):
        delete_document(f"auth_otps/{request_id}")
        raise error_response("Too many OTP attempts. Please request a fresh code.", code=401)

    if str(record.get("otp_code")) != str(otp_code):
        record["attempts"] = attempts + 1
        write_document(f"auth_otps/{request_id}", record)
        attempts_left = max(int(record.get("max_attempts", MAX_OTP_ATTEMPTS)) - record["attempts"], 0)
        raise error_response("Invalid OTP code", data={"attempts_left": attempts_left}, code=401)

    delete_document(f"auth_otps/{request_id}")
    return record
