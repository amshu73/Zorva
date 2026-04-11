import uuid
from datetime import date, datetime

from sqlalchemy import JSON, Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.ext.mutable import MutableList
from sqlalchemy.orm import Mapped, mapped_column, relationship as orm_relationship
from sqlalchemy.types import TypeDecorator

from database import Base


class GUID(TypeDecorator):
    impl = String(36)
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            return dialect.type_descriptor(UUID(as_uuid=True))
        return dialect.type_descriptor(String(36))

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        if isinstance(value, uuid.UUID):
            return value if dialect.name == "postgresql" else str(value)
        return str(uuid.UUID(str(value)))

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        return value if isinstance(value, uuid.UUID) else uuid.UUID(str(value))


class StringList(TypeDecorator):
    impl = JSON
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            return dialect.type_descriptor(ARRAY(String))
        return dialect.type_descriptor(JSON())


class UUIDList(TypeDecorator):
    impl = JSON
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            return dialect.type_descriptor(ARRAY(UUID(as_uuid=True)))
        return dialect.type_descriptor(JSON())

    def process_bind_param(self, value, dialect):
        if value is None:
            return []
        if dialect.name == "postgresql":
            return [uuid.UUID(str(item)) for item in value]
        return [str(item) for item in value]

    def process_result_value(self, value, dialect):
        if value is None:
            return []
        return [item if isinstance(item, uuid.UUID) else uuid.UUID(str(item)) for item in value]


class Worker(Base):
    __tablename__ = "workers"

    id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    phone: Mapped[str] = mapped_column(String(20), unique=True, index=True, nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    google_id: Mapped[str | None] = mapped_column(String(255), unique=True, index=True, nullable=True)
    platforms: Mapped[list[str]] = mapped_column(MutableList.as_mutable(StringList), default=list)
    fcm_token: Mapped[str | None] = mapped_column(String(255), nullable=True)
    gender: Mapped[str | None] = mapped_column(String(30), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    income_records = orm_relationship("IncomeRecord", back_populates="worker", cascade="all, delete-orphan")
    gigscore_records = orm_relationship("GigScoreRecord", back_populates="worker", cascade="all, delete-orphan")
    insurance_policies = orm_relationship("InsurancePolicy", back_populates="worker", cascade="all, delete-orphan")
    insurance_claims = orm_relationship("InsuranceClaim", back_populates="worker", cascade="all, delete-orphan")
    sos_events = orm_relationship("SOSEvent", back_populates="worker", cascade="all, delete-orphan")
    legal_cases = orm_relationship("LegalCase", back_populates="worker", cascade="all, delete-orphan")
    family_nominees = orm_relationship("FamilyNominee", back_populates="worker", cascade="all, delete-orphan")
    locations = orm_relationship("WorkerLocation", back_populates="worker", cascade="all, delete-orphan")


class IncomeRecord(Base):
    __tablename__ = "income_records"

    id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    worker_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workers.id"), index=True, nullable=False)
    platform: Mapped[str] = mapped_column(String(50), nullable=False)
    amount: Mapped[float] = mapped_column(Float, nullable=False)
    date: Mapped[date] = mapped_column(Date, nullable=False)
    hours_worked: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    notes: Mapped[str | None] = mapped_column(String(255), nullable=True)

    worker = orm_relationship("Worker", back_populates="income_records")


class GigScoreRecord(Base):
    __tablename__ = "gigscore_records"

    id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    worker_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workers.id"), index=True, nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    computed_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    income_consistency: Mapped[float] = mapped_column(Float, default=0.0)
    delivery_record: Mapped[float] = mapped_column(Float, default=0.0)
    insurance_history: Mapped[float] = mapped_column(Float, default=0.0)
    incident_free: Mapped[float] = mapped_column(Float, default=0.0)
    platform_rating: Mapped[float] = mapped_column(Float, default=0.0)
    account_age: Mapped[float] = mapped_column(Float, default=0.0)
    improvement_tips: Mapped[list[str]] = mapped_column(MutableList.as_mutable(JSON), default=list)

    worker = orm_relationship("Worker", back_populates="gigscore_records")


class InsurancePolicy(Base):
    __tablename__ = "insurance_policies"

    id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    worker_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workers.id"), index=True, nullable=False)
    plan: Mapped[str] = mapped_column(String(30), nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="active", nullable=False)
    premium_per_day: Mapped[float] = mapped_column(Float, nullable=False)
    accident_cover: Mapped[float] = mapped_column(Float, nullable=False)
    hospitalisation_cover: Mapped[float] = mapped_column(Float, nullable=False)
    income_loss_cover: Mapped[float] = mapped_column(Float, nullable=False)
    activated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    razorpay_subscription_id: Mapped[str | None] = mapped_column(String(255), nullable=True)

    worker = orm_relationship("Worker", back_populates="insurance_policies")
    claims = orm_relationship("InsuranceClaim", back_populates="policy", cascade="all, delete-orphan")


class InsuranceClaim(Base):
    __tablename__ = "insurance_claims"

    id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    policy_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("insurance_policies.id"), nullable=False)
    worker_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workers.id"), nullable=False)
    claim_type: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    incident_date: Mapped[date] = mapped_column(Date, nullable=False)
    amount_claimed: Mapped[float] = mapped_column(Float, nullable=False)
    amount_approved: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String(30), default="under_review", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    policy = orm_relationship("InsurancePolicy", back_populates="claims")
    worker = orm_relationship("Worker", back_populates="insurance_claims")


class SOSEvent(Base):
    __tablename__ = "sos_events"

    id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    worker_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workers.id"), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="active", nullable=False)
    responder_ids: Mapped[list[uuid.UUID]] = mapped_column(MutableList.as_mutable(UUIDList), default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    worker = orm_relationship("Worker", back_populates="sos_events")


class LegalCase(Base):
    __tablename__ = "legal_cases"

    id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    worker_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workers.id"), nullable=False)
    platform: Mapped[str] = mapped_column(String(50), nullable=False)
    case_type: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    appeal_letter: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="drafted", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    worker = orm_relationship("Worker", back_populates="legal_cases")


class FamilyNominee(Base):
    __tablename__ = "family_nominees"

    id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    worker_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workers.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    relationship: Mapped[str] = mapped_column(String(80), nullable=False)
    phone: Mapped[str] = mapped_column(String(20), nullable=False)
    aadhar_last4: Mapped[str] = mapped_column(String(4), nullable=False)

    worker = orm_relationship("Worker", back_populates="family_nominees")


class CollectiveIssue(Base):
    __tablename__ = "collective_issues"

    id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    platform: Mapped[str] = mapped_column(String(50), nullable=False)
    issue_type: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    reporter_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    signatures: Mapped[list[uuid.UUID]] = mapped_column(MutableList.as_mutable(UUIDList), default=list)
    status: Mapped[str] = mapped_column(String(30), default="active", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)


class WorkerLocation(Base):
    __tablename__ = "worker_locations"

    worker_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workers.id"), primary_key=True)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    is_online: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    worker = orm_relationship("Worker", back_populates="locations")
