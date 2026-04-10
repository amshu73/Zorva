from functools import lru_cache
from pathlib import Path
from tempfile import gettempdir

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent
DEFAULT_SQLITE_DB = Path(gettempdir()) / "zorva_demo.db"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Zorva"
    version: str = "1.0.0"
    environment: str = "development"

    database_url: str = Field(
        default=f"sqlite+aiosqlite:///{DEFAULT_SQLITE_DB.as_posix()}",
        alias="DATABASE_URL",
    )
    secret_key: str = Field(
        default="zorva-demo-secret-key-change-me",
        alias="SECRET_KEY",
    )
    algorithm: str = "HS256"
    access_token_expire_days: int = 30

    razorpay_key_id: str = Field(default="", alias="RAZORPAY_KEY_ID")
    razorpay_key_secret: str = Field(default="", alias="RAZORPAY_KEY_SECRET")
    openai_api_key: str = Field(default="", alias="OPENAI_API_KEY")
    twilio_account_sid: str = Field(default="", alias="TWILIO_ACCOUNT_SID")
    twilio_auth_token: str = Field(default="", alias="TWILIO_AUTH_TOKEN")
    twilio_whatsapp_from: str = Field(default="", alias="TWILIO_WHATSAPP_FROM")
    
    # Email Configuration
    smtp_server: str = Field(default="smtp.gmail.com", alias="SMTP_SERVER")
    smtp_port: int = Field(default=587, alias="SMTP_PORT")
    email_from: str = Field(default="", alias="EMAIL_FROM")
    email_password: str = Field(default="", alias="EMAIL_PASSWORD")
    
    firebase_credentials_path: str = Field(
        default=str(BASE_DIR / "firebase" / "firebase_credentials.json"),
        alias="FIREBASE_CREDENTIALS_PATH",
    )
    firebase_database_url: str = Field(default="", alias="FIREBASE_DATABASE_URL")

    model_path: str = str(BASE_DIR / "ml" / "gigscore_model.joblib")


@lru_cache
def get_settings() -> Settings:
    return Settings()
