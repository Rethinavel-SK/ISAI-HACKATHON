from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Float,
    Boolean,
    DateTime,
    ForeignKey,
    JSON,
)
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(String(64), default="SRE Lead", nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Service(Base):
    __tablename__ = "services"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128), unique=True, index=True, nullable=False)
    display_name = Column(String(255), nullable=False)
    description = Column(Text, default="", nullable=False)
    owner_team = Column(String(128), default="Platform Engineering", nullable=False)
    status = Column(String(32), default="healthy", nullable=False)  # healthy | degraded | critical
    availability_pct = Column(Float, default=99.98, nullable=False)
    latency_ms = Column(Float, default=42.0, nullable=False)
    error_rate_pct = Column(Float, default=0.05, nullable=False)
    pool_utilization_pct = Column(Float, default=24.0, nullable=False)
    cpu_pct = Column(Float, default=31.0, nullable=False)
    memory_pct = Column(Float, default=48.0, nullable=False)
    last_checked_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    incidents = relationship("Incident", back_populates="service")
    alerts = relationship("Alert", back_populates="service")
    logs = relationship("LogEntry", back_populates="service")


class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)
    incident_key = Column(String(32), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, default="", nullable=False)
    scenario_type = Column(String(64), nullable=False)  # db_pool_exhaustion | api_latency | service_unavailable | custom
    severity = Column(String(32), default="high", nullable=False)  # critical | high | medium | low
    status = Column(String(48), default="open", nullable=False)
    # open | investigating | awaiting_approval | approved | rejected | recovering | resolved
    is_simulated = Column(Boolean, default=True, nullable=False)
    service_id = Column(Integer, ForeignKey("services.id"), nullable=False)

    probable_root_cause = Column(Text, nullable=True)
    confidence_score = Column(Float, nullable=True)
    supporting_evidence = Column(JSON, default=list)
    alternative_hypotheses = Column(JSON, default=list)
    investigation_summary = Column(Text, nullable=True)
    similar_incident_ids = Column(JSON, default=list)
    llm_mode = Column(String(32), default="demo", nullable=False)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    service = relationship("Service", back_populates="incidents")
    alerts = relationship("Alert", back_populates="incident", cascade="all, delete-orphan")
    logs = relationship("LogEntry", back_populates="incident", cascade="all, delete-orphan")
    agent_executions = relationship("AgentExecution", back_populates="incident", cascade="all, delete-orphan")
    recommendations = relationship("Recommendation", back_populates="incident", cascade="all, delete-orphan")
    approvals = relationship("Approval", back_populates="incident", cascade="all, delete-orphan")
    recovery_actions = relationship("RecoveryAction", back_populates="incident", cascade="all, delete-orphan")
    postmortem = relationship("Postmortem", back_populates="incident", uselist=False, cascade="all, delete-orphan")
    chat_messages = relationship("InvestigationMessage", back_populates="incident", cascade="all, delete-orphan")


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    service_id = Column(Integer, ForeignKey("services.id"), nullable=False)
    source = Column(String(64), default="Prometheus", nullable=False)
    severity = Column(String(32), default="critical", nullable=False)
    title = Column(String(255), nullable=False)
    metric_name = Column(String(128), nullable=False)
    metric_value = Column(Float, nullable=False)
    threshold_value = Column(Float, nullable=False)
    is_simulated = Column(Boolean, default=True, nullable=False)
    triggered_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    incident = relationship("Incident", back_populates="alerts")
    service = relationship("Service", back_populates="alerts")


class LogEntry(Base):
    __tablename__ = "logs"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    service_id = Column(Integer, ForeignKey("services.id"), nullable=False)
    level = Column(String(16), default="ERROR", nullable=False)  # INFO | WARN | ERROR | CRITICAL
    message = Column(Text, nullable=False)
    error_code = Column(String(64), nullable=True)
    metadata_json = Column(JSON, default=dict)
    is_simulated = Column(Boolean, default=True, nullable=False)
    timestamp = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    incident = relationship("Incident", back_populates="logs")
    service = relationship("Service", back_populates="logs")


class AgentExecution(Base):
    __tablename__ = "agent_executions"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    agent_name = Column(String(64), nullable=False)
    step_order = Column(Integer, nullable=False)
    status = Column(String(32), default="completed", nullable=False)  # pending | running | completed | failed
    input_summary = Column(Text, default="", nullable=False)
    output_summary = Column(Text, default="", nullable=False)
    structured_output = Column(JSON, default=dict)
    tools_used = Column(JSON, default=list)
    llm_mode = Column(String(32), default="demo", nullable=False)
    duration_ms = Column(Integer, default=0, nullable=False)
    started_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    completed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    incident = relationship("Incident", back_populates="agent_executions")


class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    action_type = Column(String(64), nullable=False)  # simulate_refresh_connection_pool | simulate_restart_service | simulate_scale_service
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    risk_level = Column(String(32), default="low", nullable=False)  # low | medium | high
    risk_explanation = Column(Text, default="", nullable=False)
    expected_result = Column(Text, default="", nullable=False)
    verification_procedure = Column(Text, default="", nullable=False)
    rollback_guidance = Column(Text, default="", nullable=False)
    runbook_citations = Column(JSON, default=list)
    status = Column(String(32), default="pending", nullable=False)  # pending | approved | rejected | executed
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    incident = relationship("Incident", back_populates="recommendations")


class Approval(Base):
    __tablename__ = "approvals"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    recommendation_id = Column(Integer, ForeignKey("recommendations.id"), nullable=True)
    decision = Column(String(32), nullable=False)  # approved | rejected
    decided_by = Column(String(128), default="SRE Operator", nullable=False)
    reason = Column(Text, default="", nullable=False)
    decided_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    incident = relationship("Incident", back_populates="approvals")


class RecoveryAction(Base):
    __tablename__ = "recovery_actions"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    tool_name = Column(String(128), nullable=False)
    status = Column(String(32), default="executed", nullable=False)  # executed | verified | failed
    is_simulated = Column(Boolean, default=True, nullable=False)
    execution_log = Column(Text, default="", nullable=False)
    verification_result = Column(JSON, default=dict)
    executed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    incident = relationship("Incident", back_populates="recovery_actions")


class Runbook(Base):
    __tablename__ = "runbooks"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(128), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    category = Column(String(64), nullable=False)
    severity_scope = Column(String(64), default="all", nullable=False)
    content = Column(Text, nullable=False)
    chunk_count = Column(Integer, default=1, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Postmortem(Base):
    __tablename__ = "postmortems"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), unique=True, nullable=False)
    title = Column(String(255), nullable=False)
    summary = Column(Text, nullable=False)
    root_cause = Column(Text, nullable=False)
    timeline = Column(JSON, default=list)
    impact_assessment = Column(Text, default="", nullable=False)
    resolution_details = Column(Text, default="", nullable=False)
    preventive_actions = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    incident = relationship("Incident", back_populates="postmortem")


class InvestigationMessage(Base):
    __tablename__ = "investigation_messages"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    role = Column(String(32), nullable=False)  # user | assistant
    content = Column(Text, nullable=False)
    cited_evidence = Column(JSON, default=list)
    llm_mode = Column(String(32), default="demo", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    incident = relationship("Incident", back_populates="chat_messages")
