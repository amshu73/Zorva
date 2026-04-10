from __future__ import annotations

from copy import deepcopy
from threading import Lock

from firebase_admin import db

from services.notifications import init_firebase


_fallback_store: dict[str, dict] = {}
_fallback_lock = Lock()


def _normalize_path(path: str) -> str:
    return path.strip("/")


def write_document(path: str, payload: dict) -> dict:
    normalized_path = _normalize_path(path)
    app = init_firebase()
    if app:
        try:
            db.reference(normalized_path, app=app).set(payload)
            return {"written": True, "provider": "firebase", "path": normalized_path}
        except Exception as exc:
            with _fallback_lock:
                _fallback_store[normalized_path] = deepcopy(payload)
            return {"written": True, "provider": "fallback", "path": normalized_path, "reason": str(exc)}
    with _fallback_lock:
        _fallback_store[normalized_path] = deepcopy(payload)
    return {"written": True, "provider": "fallback", "path": normalized_path}


def get_document(path: str) -> dict | None:
    normalized_path = _normalize_path(path)
    app = init_firebase()
    if app:
        try:
            value = db.reference(normalized_path, app=app).get()
            return deepcopy(value) if isinstance(value, dict) else value
        except Exception:
            return None
    with _fallback_lock:
        value = _fallback_store.get(normalized_path)
        return deepcopy(value) if value is not None else None


def delete_document(path: str) -> dict:
    normalized_path = _normalize_path(path)
    app = init_firebase()
    if app:
        try:
            db.reference(normalized_path, app=app).delete()
            return {"deleted": True, "provider": "firebase", "path": normalized_path}
        except Exception as exc:
            with _fallback_lock:
                _fallback_store.pop(normalized_path, None)
            return {"deleted": True, "provider": "fallback", "path": normalized_path, "reason": str(exc)}
    with _fallback_lock:
        _fallback_store.pop(normalized_path, None)
    return {"deleted": True, "provider": "fallback", "path": normalized_path}
