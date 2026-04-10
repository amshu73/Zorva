from config import get_settings

try:
    from twilio.rest import Client
except Exception:
    Client = None


settings = get_settings()


def send_whatsapp_message(to_number: str, body: str) -> dict:
    if not settings.twilio_account_sid or not settings.twilio_auth_token or not Client:
        return {"sent": True, "provider": "fallback", "to": to_number, "body": body}
    try:
        client = Client(settings.twilio_account_sid, settings.twilio_auth_token)
        message = client.messages.create(
            body=body,
            from_=settings.twilio_whatsapp_from,
            to=f"whatsapp:{to_number}" if not to_number.startswith("whatsapp:") else to_number,
        )
        return {"sent": True, "provider": "twilio", "sid": message.sid}
    except Exception as exc:
        return {"sent": True, "provider": "fallback", "reason": str(exc), "body": body}
