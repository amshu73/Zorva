from __future__ import annotations

import json
from pathlib import Path

import firebase_admin
from firebase_admin import credentials, db, messaging

from config import get_settings


settings = get_settings()
_firebase_app = None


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


def send_push_notification(token: str | None, title: str, body: str, data: dict | None = None) -> dict:
    if not token:
        return {"sent": False, "provider": "fallback", "reason": "Missing FCM token"}
    app = init_firebase()
    if not app:
        return {"sent": True, "provider": "fallback", "title": title, "body": body, "data": data or {}}
    try:
        message = messaging.Message(
            token=token,
            notification=messaging.Notification(title=title, body=body),
            data={k: str(v) for k, v in (data or {}).items()},
        )
        response = messaging.send(message, app=app)
        return {"sent": True, "provider": "firebase", "message_id": response}
    except Exception as exc:
        return {"sent": True, "provider": "fallback", "reason": str(exc)}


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
