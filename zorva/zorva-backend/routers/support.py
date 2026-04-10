from fastapi import APIRouter, Depends

from models import Worker
from schemas import AssistantChatRequest, WomenModeCheckInRequest
from services.common import success_response
from services.dependencies import get_current_worker
from services.support import assistant_reply, supported_languages, women_checkin_payload, women_mode_payload
from services.whatsapp import send_whatsapp_message


router = APIRouter(tags=["support"])


@router.get("/languages")
async def languages():
    return success_response({"languages": supported_languages()}, "Supported assistant languages fetched")


@router.post("/assistant/chat")
async def assistant_chat(payload: AssistantChatRequest, current_worker: Worker = Depends(get_current_worker)):
    data = assistant_reply(payload.message, payload.language, current_worker.name, payload.mode)
    return success_response(data, "Assistant response ready")


@router.get("/women-mode")
async def women_mode(current_worker: Worker = Depends(get_current_worker)):
    return success_response(women_mode_payload(current_worker.name), "Women safety mode loaded")


@router.post("/women-mode/check-in")
async def women_mode_check_in(payload: WomenModeCheckInRequest, current_worker: Worker = Depends(get_current_worker)):
    data = women_checkin_payload(current_worker.name, payload.status, payload.eta_minutes, payload.note)
    send_whatsapp_message(current_worker.phone.replace("-", ""), data["guardian_message"])
    return success_response(data, "Guardian pulse recorded")
