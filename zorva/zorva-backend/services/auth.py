from datetime import datetime, timedelta, timezone
from uuid import UUID
import json

from jose import JWTError, jwt
from passlib.context import CryptContext
import httpx

from config import get_settings


settings = get_settings()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(worker_id: UUID) -> str:
    expires_at = datetime.now(timezone.utc) + timedelta(days=settings.access_token_expire_days)
    payload = {"sub": str(worker_id), "exp": expires_at}
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)


def decode_access_token(token: str) -> UUID | None:
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        subject = payload.get("sub")
        return UUID(subject) if subject else None
    except (JWTError, ValueError):
        return None


async def verify_google_token(google_id_token: str) -> dict | None:
    """Verify Google ID token and return token claims"""
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://www.googleapis.com/oauth2/v1/tokeninfo",
                params={"id_token": google_id_token}
            )
            if response.status_code == 200:
                return response.json()
    except Exception:
        pass
    return None
