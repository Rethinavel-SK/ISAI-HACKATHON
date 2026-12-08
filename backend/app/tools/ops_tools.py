from datetime import datetime, timezone
from typing import Any, Dict, List
from sqlalchemy.orm import Session
from app.models.entities import Incident, LogEntry, RecoveryAction, Service
from app.rag.knowledge_base import get_knowledge_base

ALLOWLISTED_TOOLS = [
    "get_service_health",
    "get_recent_logs",
    "get_service_metrics",
    "retrieve_runbook",
    "simulate_restart_service",
    "simulate_refresh_connection_pool",
    "simulate_scale_service",
    "verify_service_recovery",
]


def get_service_health(db: Session, service_id: int) -> Dict[str, Any]:
    service = db.query(Service).filter(Service.id == service_id).first()
    if not service:
        return {"error": f"Service {service_id} not found"}
    return {
        "tool": "get_service_health",
        "service_name": service.name,
        "status": service.status,
        "availability_pct": service.availability_pct,
        "last_checked_at": service.last_checked_at.isoformat(),
    }


def get_service_metrics(db: Session, service_id: int) -> Dict[str, Any]:
    service = db.query(Service).filter(Service.id == service_id).first()
    if not service:
        return {"error": f"Service {service_id} not found"}
    return {
        "tool": "get_service_metrics",
        "service_name": service.name,
        "latency_ms": service.latency_ms,
        "error_rate_pct": service.error_rate_pct,
        "pool_utilization_pct": service.pool_utilization_pct,
        "cpu_pct": service.cpu_pct,
        "memory_pct": service.memory_pct,
    }


def get_recent_logs(db: Session, incident_id: int, limit: int = 15) -> List[Dict[str, Any]]:
    logs = (
        db.query(LogEntry)
        .filter(LogEntry.incident_id == incident_id)
        .order_by(LogEntry.timestamp.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": log.id,
            "level": log.level,
            "error_code": log.error_code,
            "message": log.message,
            "timestamp": log.timestamp.isoformat(),
            "is_simulated": log.is_simulated,
        }
        for log in logs
    ]


def retrieve_runbook(query: str, top_k: int = 3) -> List[Dict[str, Any]]:
    kb = get_knowledge_base()
    return kb.retrieve(query=query, top_k=top_k)


def simulate_refresh_connection_pool(db: Session, incident: Incident) -> RecoveryAction:
    service = db.query(Service).filter(Service.id == incident.service_id).first()
    if service:
        service.pool_utilization_pct = 26.0
        service.error_rate_pct = 0.08
        service.latency_ms = 54.0
        service.availability_pct = 99.97
        service.status = "healthy"
        service.last_checked_at = datetime.now(timezone.utc)

    action = RecoveryAction(
        incident_id=incident.id,
        tool_name="simulate_refresh_connection_pool",
        status="executed",
        is_simulated=True,
        execution_log=(
            f"[SIMULATED] Gracefully drained stale DB connections for '{service.name if service else 'service'}' "
            f"and reset connection pool slots. Pool utilization dropped to 26.0%, HTTP 500 rate normalized to 0.08%."
        ),
        verification_result={},
    )
    db.add(action)
    db.commit()
    db.refresh(action)
    return action


def simulate_scale_service(db: Session, incident: Incident) -> RecoveryAction:
    service = db.query(Service).filter(Service.id == incident.service_id).first()
    if service:
        service.latency_ms = 68.0
        service.cpu_pct = 42.0
        service.error_rate_pct = 0.05
        service.availability_pct = 99.98
        service.status = "healthy"
        service.last_checked_at = datetime.now(timezone.utc)

    action = RecoveryAction(
        incident_id=incident.id,
        tool_name="simulate_scale_service",
        status="executed",
        is_simulated=True,
        execution_log=(
            f"[SIMULATED] Scaled horizontal replicas for '{service.name if service else 'service'}' from 2 to 4 instances. "
            f"Request queue drained; P95 latency improved to 68.0ms and CPU normalized to 42.0%."
        ),
        verification_result={},
    )
    db.add(action)
    db.commit()
    db.refresh(action)
    return action


def simulate_restart_service(db: Session, incident: Incident) -> RecoveryAction:
    service = db.query(Service).filter(Service.id == incident.service_id).first()
    if service:
        service.status = "healthy"
        service.availability_pct = 99.96
        service.error_rate_pct = 0.04
        service.latency_ms = 49.0
        service.cpu_pct = 33.0
        service.last_checked_at = datetime.now(timezone.utc)

    action = RecoveryAction(
        incident_id=incident.id,
        tool_name="simulate_restart_service",
        status="executed",
        is_simulated=True,
        execution_log=(
            f"[SIMULATED] Executed controlled rolling restart for '{service.name if service else 'service'}'. "
            f"Readiness and liveness probes passed; availability restored to 99.96%."
        ),
        verification_result={},
    )
    db.add(action)
    db.commit()
    db.refresh(action)
    return action


def verify_service_recovery(db: Session, incident: Incident) -> Dict[str, Any]:
    service = db.query(Service).filter(Service.id == incident.service_id).first()
    if not service:
        return {"verified": False, "reason": "Service not found"}

    passed = (
        service.status == "healthy"
        and service.availability_pct >= 99.5
        and service.error_rate_pct < 1.0
        and service.latency_ms < 250.0
        and service.pool_utilization_pct < 70.0
    )
    verification = {
        "verified": passed,
        "service_name": service.name,
        "status": service.status,
        "availability_pct": service.availability_pct,
        "error_rate_pct": service.error_rate_pct,
        "latency_ms": service.latency_ms,
        "pool_utilization_pct": service.pool_utilization_pct,
        "checked_at": datetime.now(timezone.utc).isoformat(),
    }

    latest_action = (
        db.query(RecoveryAction)
        .filter(RecoveryAction.incident_id == incident.id)
        .order_by(RecoveryAction.executed_at.desc())
        .first()
    )
    if latest_action:
        latest_action.status = "verified" if passed else "failed"
        latest_action.verification_result = verification

    if passed:
        incident.status = "resolved"
        incident.resolved_at = datetime.now(timezone.utc)

    db.commit()
    return verification
