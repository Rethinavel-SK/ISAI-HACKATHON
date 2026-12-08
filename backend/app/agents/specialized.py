import time
from datetime import datetime, timezone
from typing import Any, Dict, List
from sqlalchemy.orm import Session
from app.models.entities import (
    AgentExecution,
    Alert,
    Incident,
    Postmortem,
    Recommendation,
    RecoveryAction,
    Service,
)
from app.services.llm_provider import get_llm_provider
from app.tools.ops_tools import (
    get_recent_logs,
    get_service_health,
    get_service_metrics,
    retrieve_runbook,
)


def _record_execution(
    db: Session,
    incident_id: int,
    agent_name: str,
    step_order: int,
    input_summary: str,
    output_summary: str,
    structured_output: Dict[str, Any],
    tools_used: List[str],
    llm_mode: str,
    duration_ms: int,
    started_at: datetime,
) -> AgentExecution:
    execution = AgentExecution(
        incident_id=incident_id,
        agent_name=agent_name,
        step_order=step_order,
        status="completed",
        input_summary=input_summary,
        output_summary=output_summary,
        structured_output=structured_output,
        tools_used=tools_used,
        llm_mode=llm_mode,
        duration_ms=max(1, duration_ms),
        started_at=started_at,
        completed_at=datetime.now(timezone.utc),
    )
    db.add(execution)
    db.flush()
    return execution


def run_monitoring_agent(db: Session, incident: Incident) -> Dict[str, Any]:
    started_at = datetime.now(timezone.utc)
    t0 = time.perf_counter()
    llm = get_llm_provider()

    health = get_service_health(db, incident.service_id)
    metrics = get_service_metrics(db, incident.service_id)
    alerts = db.query(Alert).filter(Alert.incident_id == incident.id).all()
    alert_dicts = [
        {
            "title": a.title,
            "severity": a.severity,
            "metric_name": a.metric_name,
            "metric_value": a.metric_value,
            "threshold_value": a.threshold_value,
            "source": a.source,
        }
        for a in alerts
    ]

    fallback = {
        "assessed_severity": incident.severity,
        "service_status": health.get("status", "unknown"),
        "anomalies_detected": [
            f"{a['metric_name']}={a['metric_value']} (threshold {a['threshold_value']})"
            for a in alert_dicts
        ],
        "triage_summary": (
            f"Monitoring Agent detected {len(alert_dicts)} active alert(s) on "
            f"{health.get('service_name', 'service')} (status: {health.get('status')}, "
            f"availability: {health.get('availability_pct')}%)."
        ),
    }

    result = llm.generate_json(
        system_prompt=(
            "You are the Monitoring Agent in AgentOps AI. Analyze only the provided health, metrics, "
            "and alerts. Return JSON with keys: assessed_severity, service_status, anomalies_detected (list), triage_summary."
        ),
        user_prompt=f"Health: {health}\nMetrics: {metrics}\nAlerts: {alert_dicts}",
        fallback_data=fallback,
    )

    elapsed = int((time.perf_counter() - t0) * 1000)
    _record_execution(
        db=db,
        incident_id=incident.id,
        agent_name="Monitoring Agent",
        step_order=1,
        input_summary=f"Evaluated {len(alert_dicts)} alerts and live metrics for service_id={incident.service_id}",
        output_summary=result.get("triage_summary", fallback["triage_summary"]),
        structured_output={"health": health, "metrics": metrics, "analysis": result},
        tools_used=["get_service_health", "get_service_metrics"],
        llm_mode=llm.mode,
        duration_ms=elapsed,
        started_at=started_at,
    )
    return {"health": health, "metrics": metrics, "alerts": alert_dicts, "analysis": result}


def run_log_analysis_agent(db: Session, incident: Incident) -> Dict[str, Any]:
    started_at = datetime.now(timezone.utc)
    t0 = time.perf_counter()
    llm = get_llm_provider()

    logs = get_recent_logs(db, incident.id, limit=20)
    error_codes: Dict[str, int] = {}
    for entry in logs:
        code = entry.get("error_code") or entry.get("level", "UNKNOWN")
        error_codes[code] = error_codes.get(code, 0) + 1

    timestamps = [entry["timestamp"] for entry in logs]
    fallback = {
        "total_logs_inspected": len(logs),
        "error_groups": error_codes,
        "key_findings": [entry["message"] for entry in logs[:3]],
        "time_window": {
            "earliest": min(timestamps) if timestamps else None,
            "latest": max(timestamps) if timestamps else None,
        },
        "log_summary": (
            f"Log Analysis Agent inspected {len(logs)} log entries and grouped "
            f"{len(error_codes)} distinct error pattern(s): {', '.join(error_codes.keys())}."
        ),
    }

    result = llm.generate_json(
        system_prompt=(
            "You are the Log Analysis Agent. Group errors and extract factual patterns strictly from the logs. "
            "Return JSON with keys: total_logs_inspected, error_groups, key_findings (list), log_summary."
        ),
        user_prompt=f"Logs: {logs}",
        fallback_data=fallback,
    )

    elapsed = int((time.perf_counter() - t0) * 1000)
    _record_execution(
        db=db,
        incident_id=incident.id,
        agent_name="Log Analysis Agent",
        step_order=2,
        input_summary=f"Retrieved {len(logs)} logs for incident {incident.incident_key}",
        output_summary=result.get("log_summary", fallback["log_summary"]),
        structured_output={"logs_count": len(logs), "error_groups": error_codes, "analysis": result},
        tools_used=["get_recent_logs"],
        llm_mode=llm.mode,
        duration_ms=elapsed,
        started_at=started_at,
    )
    return {"logs": logs, "error_groups": error_codes, "analysis": result}


def _find_similar_incidents(db: Session, incident: Incident) -> List[Dict[str, Any]]:
    past = (
        db.query(Incident)
        .filter(
            Incident.id != incident.id,
            Incident.scenario_type == incident.scenario_type,
            Incident.probable_root_cause.isnot(None),
        )
        .order_by(Incident.created_at.desc())
        .limit(3)
        .all()
    )
    return [
        {
            "id": p.id,
            "incident_key": p.incident_key,
            "title": p.title,
            "probable_root_cause": p.probable_root_cause,
            "status": p.status,
        }
        for p in past
    ]


def run_rca_agent(
    db: Session,
    incident: Incident,
    monitoring_data: Dict[str, Any],
    log_data: Dict[str, Any],
) -> Dict[str, Any]:
    started_at = datetime.now(timezone.utc)
    t0 = time.perf_counter()
    llm = get_llm_provider()

    similar = _find_similar_incidents(db, incident)
    metrics = monitoring_data.get("metrics", {})
    health = monitoring_data.get("health", {})
    logs = log_data.get("logs", [])
    error_groups = log_data.get("error_groups", {})

    if incident.scenario_type == "db_pool_exhaustion" or metrics.get("pool_utilization_pct", 0) > 85:
        fallback = {
            "probable_root_cause": "Database connection pool exhaustion causing HTTP 500 errors and connection wait timeouts",
            "confidence_score": 0.94,
            "supporting_evidence": [
                f"pool_utilization_pct observed at {metrics.get('pool_utilization_pct')}% (threshold 85%)",
                f"error_rate_pct elevated to {metrics.get('error_rate_pct')}%",
                f"Log error codes detected: {', '.join(error_groups.keys())}",
            ],
            "alternative_hypotheses": [
                {"hypothesis": "Slow downstream SQL query holding locks", "likelihood": "medium"},
                {"hypothesis": "Transient network packet loss to primary DB", "likelihood": "low"},
            ],
            "missing_information": ["Active pg_stat_activity query snapshot"],
            "investigation_summary": (
                f"Correlated {len(logs)} error logs with {metrics.get('pool_utilization_pct')}% DB pool saturation "
                f"on {health.get('service_name')}. Root cause is database connection pool exhaustion."
            ),
        }
    elif incident.scenario_type == "api_latency" or (
        metrics.get("latency_ms", 0) > 800 and metrics.get("cpu_pct", 0) > 75
    ):
        fallback = {
            "probable_root_cause": "API performance degradation due to worker saturation and request queue backpressure",
            "confidence_score": 0.91,
            "supporting_evidence": [
                f"P95 latency_ms measured at {metrics.get('latency_ms')}ms",
                f"cpu_pct saturated at {metrics.get('cpu_pct')}%",
                f"Log patterns show: {', '.join(error_groups.keys())}",
            ],
            "alternative_hypotheses": [
                {"hypothesis": "Upstream third-party gateway slowdown", "likelihood": "medium"},
                {"hypothesis": "Inefficient N+1 serialization path", "likelihood": "low"},
            ],
            "missing_information": ["Distributed trace span breakdown"],
            "investigation_summary": (
                f"Correlated high latency ({metrics.get('latency_ms')}ms) and CPU saturation ({metrics.get('cpu_pct')}%) "
                f"with queue backpressure logs on {health.get('service_name')}."
            ),
        }
    else:
        fallback = {
            "probable_root_cause": "Service availability failure with failed readiness probes and HTTP 503 responses",
            "confidence_score": 0.93,
            "supporting_evidence": [
                f"availability_pct dropped to {health.get('availability_pct')}%",
                f"error_rate_pct at {metrics.get('error_rate_pct')}% with HTTP 503 surge",
                f"Healthcheck and worker logs: {', '.join(error_groups.keys())}",
            ],
            "alternative_hypotheses": [
                {"hypothesis": "Container OOM kill (exit 137) under memory pressure", "likelihood": "medium"},
                {"hypothesis": "Ingress TLS or port binding misconfiguration", "likelihood": "low"},
            ],
            "missing_information": ["Last container termination exit reason from orchestrator"],
            "investigation_summary": (
                f"Correlated failed /healthz probes and {metrics.get('error_rate_pct')}% HTTP 503 rate "
                f"on {health.get('service_name')}. Service requires controlled restart."
            ),
        }

    result = llm.generate_json(
        system_prompt=(
            "You are the Root Cause Analysis Agent. Correlate ONLY the provided metrics, alerts, logs, and similar incidents. "
            "Never invent evidence. Return JSON with keys: probable_root_cause, confidence_score (0-1 float), "
            "supporting_evidence (list of strings), alternative_hypotheses (list of {hypothesis, likelihood}), "
            "missing_information (list), investigation_summary."
        ),
        user_prompt=(
            f"Health: {health}\nMetrics: {metrics}\nError groups: {error_groups}\n"
            f"Logs sample: {logs[:5]}\nSimilar historical incidents: {similar}"
        ),
        fallback_data=fallback,
    )

    incident.probable_root_cause = result.get("probable_root_cause", fallback["probable_root_cause"])
    incident.confidence_score = float(result.get("confidence_score", fallback["confidence_score"]))
    incident.supporting_evidence = result.get("supporting_evidence", fallback["supporting_evidence"])
    incident.alternative_hypotheses = result.get("alternative_hypotheses", fallback["alternative_hypotheses"])
    incident.investigation_summary = result.get("investigation_summary", fallback["investigation_summary"])
    incident.similar_incident_ids = [s["id"] for s in similar]
    incident.llm_mode = llm.mode

    elapsed = int((time.perf_counter() - t0) * 1000)
    _record_execution(
        db=db,
        incident_id=incident.id,
        agent_name="Root Cause Analysis Agent",
        step_order=3,
        input_summary="Correlated monitoring metrics, alerts, log patterns, and incident memory",
        output_summary=incident.investigation_summary or "",
        structured_output={**result, "similar_incidents": similar},
        tools_used=["get_service_metrics", "get_recent_logs"],
        llm_mode=llm.mode,
        duration_ms=elapsed,
        started_at=started_at,
    )
    return {"rca": result, "similar_incidents": similar}


def run_resolution_agent(
    db: Session,
    incident: Incident,
    rca_data: Dict[str, Any],
) -> Dict[str, Any]:
    started_at = datetime.now(timezone.utc)
    t0 = time.perf_counter()
    llm = get_llm_provider()

    query = f"{incident.title} {incident.probable_root_cause or ''} {incident.scenario_type}"
    runbook_matches = retrieve_runbook(query=query, top_k=3)

    if incident.scenario_type == "db_pool_exhaustion":
        action_type = "simulate_refresh_connection_pool"
        title = "Simulated Connection Pool Refresh"
        desc = "Gracefully drain stale database connections and reset pool slots to clear pool exhaustion."
        risk_level = "low"
        risk_explanation = "Low risk: active committed transactions complete normally while idle/leaked sockets are recycled."
        expected_result = "DB pool utilization drops below 40% and HTTP 500 error rate returns below 0.5%."
        verification = "Run verify_service_recovery() and confirm pool_utilization_pct < 50% and error_rate_pct < 0.5%."
        rollback = "If pool exhaustion recurs within 60s, throttle background workers or fail over to read replica."
    elif incident.scenario_type == "api_latency":
        action_type = "simulate_scale_service"
        title = "Simulated Horizontal Service Scale-Out"
        desc = "Scale service replicas from 2 to 4 instances to drain request queue backpressure and reduce P95 latency."
        risk_level = "low"
        risk_explanation = "Low risk: additive horizontal scaling does not interrupt existing worker processes."
        expected_result = "Request queue drains, P95 latency drops under 150ms, and CPU normalizes below 60%."
        verification = "Run verify_service_recovery() and confirm latency_ms < 200ms and cpu_pct < 65%."
        rollback = "Scale replicas back down to 2 if downstream database contention increases."
    else:
        action_type = "simulate_restart_service"
        title = "Simulated Controlled Service Restart"
        desc = "Perform a controlled rolling restart of the unresponsive service instance to restore health probes."
        risk_level = "medium"
        risk_explanation = "Medium risk: cycling the instance briefly interrupts in-flight requests until readiness passes."
        expected_result = "Service passes /healthz readiness probes and availability recovers above 99.9%."
        verification = "Run verify_service_recovery() and confirm status == healthy and availability_pct >= 99.5%."
        rollback = "If health checks fail after restart, divert ingress traffic to standby region."

    fallback = {
        "action_type": action_type,
        "title": title,
        "description": desc,
        "risk_level": risk_level,
        "risk_explanation": risk_explanation,
        "expected_result": expected_result,
        "verification_procedure": verification,
        "rollback_guidance": rollback,
    }

    result = llm.generate_json(
        system_prompt=(
            "You are the Resolution Agent. Recommend ONLY one of these allowlisted simulated actions: "
            "simulate_refresh_connection_pool, simulate_scale_service, simulate_restart_service. "
            "Base your recommendation on the retrieved runbooks and RCA. Return JSON with keys: "
            "action_type, title, description, risk_level (low|medium|high), risk_explanation, "
            "expected_result, verification_procedure, rollback_guidance."
        ),
        user_prompt=f"RCA: {rca_data}\nRetrieved Runbooks: {runbook_matches}",
        fallback_data=fallback,
    )

    chosen_action = result.get("action_type", action_type)
    if chosen_action not in {
        "simulate_refresh_connection_pool",
        "simulate_scale_service",
        "simulate_restart_service",
    }:
        chosen_action = action_type

    # Clear previous pending recommendations on re-investigation
    db.query(Recommendation).filter(
        Recommendation.incident_id == incident.id,
        Recommendation.status == "pending",
    ).delete()

    rec = Recommendation(
        incident_id=incident.id,
        action_type=chosen_action,
        title=result.get("title", title),
        description=result.get("description", desc),
        risk_level=result.get("risk_level", risk_level),
        risk_explanation=result.get("risk_explanation", risk_explanation),
        expected_result=result.get("expected_result", expected_result),
        verification_procedure=result.get("verification_procedure", verification),
        rollback_guidance=result.get("rollback_guidance", rollback),
        runbook_citations=runbook_matches,
        status="pending",
    )
    db.add(rec)
    incident.status = "awaiting_approval"

    elapsed = int((time.perf_counter() - t0) * 1000)
    _record_execution(
        db=db,
        incident_id=incident.id,
        agent_name="Resolution Agent",
        step_order=4,
        input_summary=f"Queried ChromaDB RAG for '{incident.scenario_type}' runbooks",
        output_summary=f"Recommended '{rec.title}' ({rec.risk_level} risk) citing {len(runbook_matches)} runbook(s). Awaiting human approval.",
        structured_output={"recommendation": result, "runbook_citations": runbook_matches},
        tools_used=["retrieve_runbook"],
        llm_mode=llm.mode,
        duration_ms=elapsed,
        started_at=started_at,
    )
    return {"recommendation_id": rec.id, "runbook_citations": runbook_matches, "analysis": result}


def run_reporting_agent(db: Session, incident: Incident) -> Postmortem:
    started_at = datetime.now(timezone.utc)
    t0 = time.perf_counter()
    llm = get_llm_provider()

    service = db.query(Service).filter(Service.id == incident.service_id).first()
    actions = db.query(RecoveryAction).filter(RecoveryAction.incident_id == incident.id).all()
    executions = (
        db.query(AgentExecution)
        .filter(AgentExecution.incident_id == incident.id)
        .order_by(AgentExecution.step_order.asc())
        .all()
    )

    timeline = [
        {
            "timestamp": incident.created_at.isoformat(),
            "event": f"Incident {incident.incident_key} triggered ({incident.severity.upper()})",
        }
    ]
    for ex in executions:
        timeline.append(
            {
                "timestamp": ex.completed_at.isoformat(),
                "event": f"{ex.agent_name}: {ex.output_summary}",
            }
        )
    for act in actions:
        timeline.append(
            {
                "timestamp": act.executed_at.isoformat(),
                "event": f"Recovery tool '{act.tool_name}' ({act.status}): {act.execution_log}",
            }
        )

    fallback = {
        "title": f"Postmortem: {incident.title}",
        "summary": (
            f"Incident {incident.incident_key} impacted {service.display_name if service else 'target service'}. "
            f"Multi-agent investigation identified: {incident.probable_root_cause}. "
            f"Human-approved simulated recovery restored service health."
        ),
        "impact_assessment": (
            f"Service {service.name if service else 'unknown'} experienced {incident.severity} degradation "
            f"with simulated telemetry anomalies."
        ),
        "resolution_details": actions[-1].execution_log if actions else "Resolved via human-approved remediation.",
        "preventive_actions": [
            "Configure automated early-warning thresholds before saturation reaches critical limits.",
            "Review runbook coverage and synthetic health probe intervals for affected service.",
            "Add regression test case to AgentOps AI evaluation suite.",
        ],
    }

    result = llm.generate_json(
        system_prompt=(
            "You are the Reporting Agent. Generate a concise, factual postmortem strictly from the incident record. "
            "Return JSON with keys: title, summary, impact_assessment, resolution_details, preventive_actions (list of strings)."
        ),
        user_prompt=f"Incident: {incident.title}\nRCA: {incident.probable_root_cause}\nTimeline: {timeline}",
        fallback_data=fallback,
    )

    existing_pm = db.query(Postmortem).filter(Postmortem.incident_id == incident.id).first()
    if existing_pm:
        existing_pm.title = result.get("title", fallback["title"])
        existing_pm.summary = result.get("summary", fallback["summary"])
        existing_pm.root_cause = incident.probable_root_cause or "Under investigation"
        existing_pm.timeline = timeline
        existing_pm.impact_assessment = result.get("impact_assessment", fallback["impact_assessment"])
        existing_pm.resolution_details = result.get("resolution_details", fallback["resolution_details"])
        existing_pm.preventive_actions = result.get("preventive_actions", fallback["preventive_actions"])
        pm = existing_pm
    else:
        pm = Postmortem(
            incident_id=incident.id,
            title=result.get("title", fallback["title"]),
            summary=result.get("summary", fallback["summary"]),
            root_cause=incident.probable_root_cause or "Under investigation",
            timeline=timeline,
            impact_assessment=result.get("impact_assessment", fallback["impact_assessment"]),
            resolution_details=result.get("resolution_details", fallback["resolution_details"]),
            preventive_actions=result.get("preventive_actions", fallback["preventive_actions"]),
        )
        db.add(pm)

    elapsed = int((time.perf_counter() - t0) * 1000)
    _record_execution(
        db=db,
        incident_id=incident.id,
        agent_name="Reporting Agent",
        step_order=5,
        input_summary="Compiled investigation timeline, root cause, and recovery verification",
        output_summary=f"Generated structured postmortem report '{pm.title}'.",
        structured_output={"postmortem_title": pm.title, "timeline_events": len(timeline)},
        tools_used=["verify_service_recovery"],
        llm_mode=llm.mode,
        duration_ms=elapsed,
        started_at=started_at,
    )
    db.commit()
    db.refresh(pm)
    return pm
