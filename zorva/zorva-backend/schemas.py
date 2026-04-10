from datetime import date, datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class APIResponse(BaseModel):
    success: bool = True
    data: Any = Field(default_factory=dict)
    message: str = "OK"


class WorkerRegister(BaseModel):
    name: str
    phone: str
    email: EmailStr
    password: str
    platforms: list[str]
    gender: str | None = None


class WorkerLogin(BaseModel):
    phone: str
    password: str


class GoogleSignIn(BaseModel):
    google_id_token: str
    name: str | None = None
    email: EmailStr | None = None


class LoginOTPVerify(BaseModel):
    request_id: str
    otp_code: str = Field(min_length=4, max_length=8)


class FCMTokenUpdate(BaseModel):
    fcm_token: str


class WorkerPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    phone: str
    email: EmailStr
    platforms: list[str]
    fcm_token: str | None = None
    gender: str | None = None
    created_at: datetime
    is_active: bool


class IncomeEntryCreate(BaseModel):
    platform: str
    amount: float
    date: date
    hours_worked: float
    notes: str | None = None


class BankTransaction(BaseModel):
    description: str
    amount: float
    date: date
    type: str


class BankStatementUpload(BaseModel):
    transactions: list[BankTransaction]


class ScrapeRequest(BaseModel):
    html_content: str
    platform: str | None = None  # override auto-detection
    save: bool = False            # save daily earning as an IncomeRecord


class MockScrapeRequest(BaseModel):
    platform: str                 # e.g. "swiggy", "uber", "blinkit"
    save: bool = False


class InsuranceActivateRequest(BaseModel):
    plan: str


class InsuranceClaimRequest(BaseModel):
    claim_type: str
    description: str
    incident_date: date
    amount_claimed: float


class CoverageCheckRequest(BaseModel):
    platform: str
    timestamp: datetime


class SOSTriggerRequest(BaseModel):
    latitude: float
    longitude: float


class SOSRespondRequest(BaseModel):
    sos_id: UUID
    action: str


class SOSCancelRequest(BaseModel):
    sos_id: UUID


class LegalAppealRequest(BaseModel):
    platform: str
    deactivation_date: date
    reason_given: str
    worker_statement: str


class LegalComplaintRequest(BaseModel):
    platform: str
    complaint_type: str
    description: str


class FatigueRequest(BaseModel):
    hours_worked_today: float
    current_hour: int
    acceptance_rate: float


class FamilyNomineeCreate(BaseModel):
    name: str
    relationship: str
    phone: str
    aadhar_last4: str


class CollectiveIssueCreate(BaseModel):
    platform: str
    issue_type: str
    description: str


class AssistantChatRequest(BaseModel):
    message: str
    language: str = "en"
    mode: str = "general"
    conversation: list[dict[str, str]] = Field(default_factory=list)


class WomenModeCheckInRequest(BaseModel):
    status: str = "safe"
    eta_minutes: int | None = None
    note: str | None = None
