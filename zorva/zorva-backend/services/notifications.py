from __future__ import annotations

import json
from pathlib import Path

import httpx
import firebase_admin
from firebase_admin import credentials, db, messaging

from config import get_settings


settings = get_settings()
_firebase_app = None

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"


def init_firebase():
    global _firebase_app
    if _firebase_app:
        return _firebase_app
    try:
        cred_path = Path(settings.firebase_credentials_path)
        if not cred_path.exists() or not settings.firebase_database_url:
            return None
        cred = credentials.Certificate(json.loads(cred_path.read_text(encoding="utf-8")))
        _firebase_app = firebase_admin.initialize_app(
            cred,
            {"databaseURL": settings.firebase_database_url},
        )
        return _firebase_app
    except Exception:
        return None


def _send_expo_push(token: str, title: str, body: str, data: dict | None = None) -> dict:
    """Send a push notification via Expo's Push API (for ExponentPushToken[...] tokens)."""
    payload = {
        "to": token,
        "title": title,
        "body": body,
        "sound": "default",
        "priority": "high",
        "data": data or {},
    }
    try:
        response = httpx.post(
            EXPO_PUSH_URL,
            json=payload,
            headers={"Accept": "application/json", "Content-Type": "application/json"},
            timeout=10.0,
        )
        result = response.json()
        ticket = result.get("data", {})
        if ticket.get("status") == "error":
            return {"sent": False, "provider": "expo", "reason": ticket.get("message", "Unknown error")}
        return {"sent": True, "provider": "expo", "ticket": ticket}
    except Exception as exc:
        return {"sent": False, "provider": "expo", "reason": str(exc)}


def send_push_notification(token: str | None, title: str, body: str, data: dict | None = None) -> dict:
    if not token:
        return {"sent": False, "provider": "none", "reason": "Missing token"}

    # Expo push tokens start with "ExponentPushToken[" — use Expo's Push API
    if token.startswith("ExponentPushToken["):
        return _send_expo_push(token, title, body, data)

    # Raw FCM device token — use Firebase Admin SDK
    app = init_firebase()
    if not app:
        return {"sent": False, "provider": "none", "reason": "Firebase not configured and not an Expo token"}
    try:
        message = messaging.Message(
            token=token,
            notification=messaging.Notification(title=title, body=body),
            data={k: str(v) for k, v in (data or {}).items()},
        )
        response = messaging.send(message, app=app)
        return {"sent": True, "provider": "firebase", "message_id": response}
    except Exception as exc:
        return {"sent": False, "provider": "firebase", "reason": str(exc)}


def write_realtime(path: str, payload: dict) -> dict:
    app = init_firebase()
    if not app:
        return {"written": False, "provider": "fallback", "path": path, "payload": payload}
    try:
        reference = db.reference(path, app=app)
        reference.set(payload)
        return {"written": True, "provider": "firebase", "path": path}
    except Exception as exc:
        return {"written": False, "provider": "fallback", "reason": str(exc), "path": path, "payload": payload}
