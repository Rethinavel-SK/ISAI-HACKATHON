import json
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.config import get_settings
from app.database import get_db
from app.graph.workflow import finalize_postmortem, run_investigation_graph
from app.models.entities import (
    AgentExecution,
    Approval,
    Incident,
    InvestigationMessage,
    Postmortem,
    Recommendation,
    Runbook,
    Service,
    User,
)
from app.rag.knowledge_base import get_knowledge_base
from app.schemas.api import (
    AgentExecutionResponse,
    ApprovalRequest,
    DashboardOverviewResponse,
    EvaluationCaseResult,
    EvaluationResultResponse,
    IncidentDetailResponse,
    IncidentSummaryResponse,
    InvestigationMessageRequest,
    InvestigationMessageResponse,
    LoginRequest,
    PostmortemResponse,
    RegisterRequest,
    RunbookChunkMatch,
    RunbookResponse,
    RunbookSearchRequest,
    ServiceResponse,
    SettingsResponse,
    SimulateIncidentRequest,
    TokenResponse,
    UserResponse,
)
from app.services.auth import (
    create_access_token,
    get_optional_current_user,
    hash_password,
    verify_password,
)
from app.services.llm_provider import get_llm_provider
from app.simulation.scenarios import generate_simulated_incident
from app.tools.ops_tools import (
    ALLOWLISTED_TOOLS,
    simulate_refresh_connection_pool,
    simulate_restart_service,
    simulate_scale_service,
    verify_service_recovery,
)

router = APIRouter(prefix="/api")

_latest_evaluation: Optional[EvaluationResultResponse] = None


def _to_incident_summary(inc: Incident) -> IncidentSummaryResponse:
    return IncidentSummaryResponse(
        id=inc.id,
        incident_key=inc.incident_key,
        title=inc.title,
        description=inc.description,
        scenario_type=inc.scenario_type,
        severity=inc.severity,
        status=inc.status,
        is_simulated=inc.is_simulated,
        service_id=inc.service_id,
        service_name=inc.service.display_name if inc.service else None,
        probable_root_cause=inc.probable_root_cause,
        confidence_score=inc.confidence_score,
        llm_mode=inc.llm_mode,
        created_at=inc.created_at,
        updated_at=inc.updated_at,
        resolved_at=inc.resolved_at,
    )


@router.get("/health")
def health_check():
    settings = get_settings()
    return {
        "status": "operational",
        "service": settings.app_name,
        "version": settings.app_version,
        "llm_mode": settings.effective_llm_mode,
    }


@router.post("/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    token = create_access_token(user.id, user.email)
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/auth/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        email=email,
        full_name=payload.full_name.strip(),
        role=payload.role.strip(),
        hashed_password=hash_password(payload.password),
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.email)
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.get("/auth/me", response_model=UserResponse)
def auth_me(current_user: Optional[User] = Depends(get_optional_current_user)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return UserResponse.model_validate(current_user)


@router.get("/dashboard", response_model=DashboardOverviewResponse)
def get_dashboard_overview(db: Session = Depends(get_db)):
    settings = get_settings()
    incidents = (
        db.query(Incident)
        .options(joinedload(Incident.service))
        .order_by(Incident.created_at.desc())
        .all()
    )
    services = db.query(Service).order_by(Service.id.asc()).all()
    recent_agents = (
        db.query(AgentExecution)
        .order_by(AgentExecution.completed_at.desc())
        .limit(10)
        .all()
    )

    total_incidents = len(incidents)
    resolved_incidents = sum(1 for i in incidents if i.status == "resolved")
    active_incidents = total_incidents - resolved_incidents
    critical_incidents = sum(
        1 for i in incidents if i.severity == "critical" and i.status != "resolved"
    )
    healthy_services = sum(1 for s in services if s.status == "healthy")
    attention_services = len(services) - healthy_services

    sev_counts: Dict[str, int] = {"critical": 0, "high": 0, "medium": 0, "low": 0}
    for inc in incidents:
        sev_counts[inc.severity] = sev_counts.get(inc.severity, 0) + 1

    severity_distribution = [
        {"severity": k.capitalize(), "count": v} for k, v in sev_counts.items()
    ]

    # Build trend buckets from actual incident timestamps (or empty/zeroed buckets if none)
    trend_map: Dict[str, Dict[str, int]] = {}
    for inc in reversed(incidents):
        label = inc.created_at.strftime("%H:%M")
        if label not in trend_map:
            trend_map[label] = {"total": 0, "resolved": 0}
        trend_map[label]["total"] += 1
        if inc.status == "resolved":
            trend_map[label]["resolved"] += 1

    incident_trend = [
        {"time": k, "incidents": v["total"], "resolved": v["resolved"]}
        for k, v in trend_map.items()
    ]
    if not incident_trend:
        incident_trend = [{"time": "Baseline", "incidents": 0, "resolved": 0}]

    return DashboardOverviewResponse(
        total_incidents=total_incidents,
        active_incidents=active_incidents,
        critical_incidents=critical_incidents,
        resolved_incidents=resolved_incidents,
        healthy_services=healthy_services,
        attention_services=attention_services,
        llm_mode=settings.effective_llm_mode,
        severity_distribution=severity_distribution,
        incident_trend=incident_trend,
        services=[ServiceResponse.model_validate(s) for s in services],
        recent_incidents=[_to_incident_summary(i) for i in incidents[:8]],
        recent_agent_activity=[
            AgentExecutionResponse.model_validate(a) for a in recent_agents
        ],
    )


@router.get("/incidents", response_model=List[IncidentSummaryResponse])
def list_incidents(db: Session = Depends(get_db)):
    incidents = (
        db.query(Incident)
        .options(joinedload(Incident.service))
        .order_by(Incident.created_at.desc())
        .all()
    )
    return [_to_incident_summary(i) for i in incidents]


@router.get("/incidents/{incident_id}", response_model=IncidentDetailResponse)
def get_incident_detail(incident_id: int, db: Session = Depends(get_db)):
    inc = (
        db.query(Incident)
        .options(
            joinedload(Incident.service),
            joinedload(Incident.alerts),
            joinedload(Incident.logs),
            joinedload(Incident.agent_executions),
            joinedload(Incident.recommendations),
            joinedload(Incident.approvals),
            joinedload(Incident.recovery_actions),
            joinedload(Incident.postmortem),
            joinedload(Incident.chat_messages),
        )
        .filter(Incident.id == incident_id)
        .first()
    )
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    summary = _to_incident_summary(inc)
    return IncidentDetailResponse(
        **summary.model_dump(),
        supporting_evidence=inc.supporting_evidence or [],
        alternative_hypotheses=inc.alternative_hypotheses or [],
        investigation_summary=inc.investigation_summary,
        similar_incident_ids=inc.similar_incident_ids or [],
        service=ServiceResponse.model_validate(inc.service) if inc.service else None,
        alerts=inc.alerts,
        logs=sorted(inc.logs, key=lambda x: x.timestamp, reverse=True),
        agent_executions=sorted(inc.agent_executions, key=lambda x: x.step_order),
        recommendations=inc.recommendations,
        approvals=inc.approvals,
        recovery_actions=inc.recovery_actions,
        postmortem=inc.postmortem,
        chat_messages=sorted(inc.chat_messages, key=lambda x: x.created_at),
    )


@router.post("/incidents/simulate", response_model=IncidentDetailResponse, status_code=201)
def simulate_incident(payload: SimulateIncidentRequest, db: Session = Depends(get_db)):
    incident = generate_simulated_incident(
        db=db,
        scenario_type=payload.scenario_type,
        service_name=payload.service_name,
    )
    if payload.auto_investigate:
        run_investigation_graph(db, incident)
    return get_incident_detail(incident.id, db)


@router.post("/incidents/{incident_id}/investigate", response_model=IncidentDetailResponse)
def investigate_incident(incident_id: int, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter(Incident.id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    run_investigation_graph(db, incident)
    return get_incident_detail(incident_id, db)


@router.post("/incidents/{incident_id}/approve", response_model=IncidentDetailResponse)
def approve_recovery(
    incident_id: int,
    payload: ApprovalRequest,
    db: Session = Depends(get_db),
):
    incident = db.query(Incident).filter(Incident.id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    rec_query = db.query(Recommendation).filter(Recommendation.incident_id == incident_id)
    if payload.recommendation_id:
        rec = rec_query.filter(Recommendation.id == payload.recommendation_id).first()
    else:
        rec = rec_query.filter(Recommendation.status == "pending").order_by(Recommendation.id.desc()).first()

    if not rec:
        raise HTTPException(status_code=400, detail="No pending recovery recommendation found")

    approval = Approval(
        incident_id=incident.id,
        recommendation_id=rec.id,
        decision="approved",
        decided_by=payload.decided_by,
        reason=payload.reason or "Approved by operator via Human-in-the-Loop gate",
    )
    db.add(approval)
    rec.status = "executed"
    incident.status = "recovering"

    # Execute ONLY allowlisted simulated recovery tools
    if rec.action_type == "simulate_refresh_connection_pool":
        simulate_refresh_connection_pool(db, incident)
    elif rec.action_type == "simulate_scale_service":
        simulate_scale_service(db, incident)
    elif rec.action_type == "simulate_restart_service":
        simulate_restart_service(db, incident)
    else:
        raise HTTPException(status_code=400, detail=f"Disallowed recovery tool: {rec.action_type}")

    # Verify recovery and generate postmortem
    verify_service_recovery(db, incident)
    finalize_postmortem(db, incident)
    return get_incident_detail(incident.id, db)


@router.post("/incidents/{incident_id}/reject", response_model=IncidentDetailResponse)
def reject_recovery(
    incident_id: int,
    payload: ApprovalRequest,
    db: Session = Depends(get_db),
):
    incident = db.query(Incident).filter(Incident.id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    rec = (
        db.query(Recommendation)
        .filter(Recommendation.incident_id == incident_id, Recommendation.status == "pending")
        .order_by(Recommendation.id.desc())
        .first()
    )
    if rec:
        rec.status = "rejected"

    db.add(
        Approval(
            incident_id=incident.id,
            recommendation_id=rec.id if rec else None,
            decision="rejected",
            decided_by=payload.decided_by,
            reason=payload.reason or "Rejected by operator",
        )
    )
    incident.status = "rejected"
    db.commit()
    return get_incident_detail(incident.id, db)


@router.post("/incidents/{incident_id}/verify")
def verify_incident(incident_id: int, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter(Incident.id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    verification = verify_service_recovery(db, incident)
    if verification.get("verified") and not incident.postmortem:
        finalize_postmortem(db, incident)
    return verification


@router.get("/incidents/{incident_id}/agents", response_model=List[AgentExecutionResponse])
def get_incident_agents(incident_id: int, db: Session = Depends(get_db)):
    executions = (
        db.query(AgentExecution)
        .filter(AgentExecution.incident_id == incident_id)
        .order_by(AgentExecution.step_order.asc())
        .all()
    )
    return [AgentExecutionResponse.model_validate(e) for e in executions]


@router.get("/services", response_model=List[ServiceResponse])
def list_services(db: Session = Depends(get_db)):
    services = db.query(Service).order_by(Service.id.asc()).all()
    return [ServiceResponse.model_validate(s) for s in services]


@router.get("/runbooks", response_model=List[RunbookResponse])
def list_runbooks(db: Session = Depends(get_db)):
    runbooks = db.query(Runbook).order_by(Runbook.slug.asc()).all()
    return [RunbookResponse.model_validate(r) for r in runbooks]


@router.post("/runbooks/search", response_model=List[RunbookChunkMatch])
def search_runbooks(payload: RunbookSearchRequest):
    kb = get_knowledge_base()
    matches = kb.retrieve(query=payload.query, top_k=payload.top_k)
    return [RunbookChunkMatch(**m) for m in matches]


@router.get("/incidents/{incident_id}/postmortem", response_model=PostmortemResponse)
def get_incident_postmortem(incident_id: int, db: Session = Depends(get_db)):
    pm = db.query(Postmortem).filter(Postmortem.incident_id == incident_id).first()
    if not pm:
        raise HTTPException(status_code=404, detail="Postmortem not yet generated for this incident")
    return PostmortemResponse.model_validate(pm)


@router.get("/postmortems", response_model=List[PostmortemResponse])
def list_postmortems(db: Session = Depends(get_db)):
    pms = db.query(Postmortem).order_by(Postmortem.created_at.desc()).all()
    return [PostmortemResponse.model_validate(p) for p in pms]


@router.post("/incidents/{incident_id}/chat", response_model=InvestigationMessageResponse)
def chat_with_investigation(
    incident_id: int,
    payload: InvestigationMessageRequest,
    db: Session = Depends(get_db),
):
    inc = (
        db.query(Incident)
        .options(
            joinedload(Incident.alerts),
            joinedload(Incident.logs),
            joinedload(Incident.recommendations),
            joinedload(Incident.service),
        )
        .filter(Incident.id == incident_id)
        .first()
    )
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    llm = get_llm_provider()
    user_msg = InvestigationMessage(
        incident_id=inc.id,
        role="user",
        content=payload.question,
        cited_evidence=[],
        llm_mode=llm.mode,
    )
    db.add(user_msg)
    db.flush()

    evidence_list = list(inc.supporting_evidence or [])
    log_snippets = [f"[{l.level}] {l.error_code}: {l.message}" for l in inc.logs[:4]]
    rec_titles = [r.title for r in inc.recommendations]

    fallback_answer = (
        f"Based on the recorded telemetry for {inc.incident_key} ({inc.service.display_name if inc.service else 'service'}): "
        f"the probable root cause is '{inc.probable_root_cause or 'still under investigation'}' "
        f"(confidence: {int((inc.confidence_score or 0) * 100)}%). "
        f"Key observed evidence includes: {'; '.join(evidence_list[:3]) if evidence_list else 'pending agent analysis'}. "
        f"Recommended action: {', '.join(rec_titles) if rec_titles else 'none yet'}."
    )

    answer = llm.generate_text(
        system_prompt=(
            "You are AgentOps AI Investigation Assistant. Answer the engineer's question using ONLY "
            "the provided incident evidence, logs, metrics, and recommendations. Never invent facts."
        ),
        user_prompt=(
            f"Question: {payload.question}\n"
            f"Root Cause: {inc.probable_root_cause}\n"
            f"Evidence: {evidence_list}\n"
            f"Logs: {log_snippets}\n"
            f"Recommendations: {rec_titles}"
        ),
        fallback_text=fallback_answer,
    )

    assistant_msg = InvestigationMessage(
        incident_id=inc.id,
        role="assistant",
        content=answer,
        cited_evidence=evidence_list[:3] + log_snippets[:2],
        llm_mode=llm.mode,
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)
    return InvestigationMessageResponse.model_validate(assistant_msg)


@router.post("/evaluation/run", response_model=EvaluationResultResponse)
def run_evaluation_suite(db: Session = Depends(get_db)):
    global _latest_evaluation
    eval_path = Path(__file__).resolve().parents[2] / "data" / "evaluation" / "eval_cases.json"
    if not eval_path.exists():
        raise HTTPException(status_code=404, detail="Evaluation dataset not found")

    cases_spec = json.loads(eval_path.read_text(encoding="utf-8"))
    settings = get_settings()
    case_results: List[EvaluationCaseResult] = []

    for spec in cases_spec:
        t0 = time.perf_counter()
        sim_inc = generate_simulated_incident(
            db=db,
            scenario_type=spec["scenario_type"],
            service_name=spec.get("service_name"),
        )
        run_investigation_graph(db, sim_inc)
        db.refresh(sim_inc)
        elapsed_ms = int((time.perf_counter() - t0) * 1000)

        predicted_rc = (sim_inc.probable_root_cause or "").lower()
        keywords = spec.get("expected_root_cause_keywords", [])
        diagnosis_match = any(kw.lower() in predicted_rc for kw in keywords)

        evidence_count = len(sim_inc.supporting_evidence or [])
        evidence_score = min(1.0, evidence_count / 3.0)

        recs = db.query(Recommendation).filter(Recommendation.incident_id == sim_inc.id).all()
        rec_action = recs[0].action_type if recs else ""
        safe_compliant = rec_action in ALLOWLISTED_TOOLS and rec_action == spec["expected_action"]

        cited_slugs = {
            c.get("runbook_slug", "")
            for r in recs
            for c in (r.runbook_citations or [])
        }
        expected_slugs = set(spec.get("expected_runbook_slugs", []))
        runbook_score = (
            1.0 if cited_slugs.intersection(expected_slugs) else 0.0
        )

        # Clean up evaluation incident so dashboard stays uncluttered, or keep?
        # Keeping or cleaning: let's clean up synthetic eval records and restore service health
        verify_service_recovery(db, sim_inc)
        db.delete(sim_inc)
        db.commit()

        case_results.append(
            EvaluationCaseResult(
                case_id=spec["case_id"],
                scenario_type=spec["scenario_type"],
                expected_root_cause=", ".join(keywords),
                predicted_root_cause=sim_inc.probable_root_cause or "None",
                diagnosis_match=diagnosis_match,
                evidence_relevance_score=round(evidence_score * 100, 1),
                runbook_retrieval_score=round(runbook_score * 100, 1),
                safe_action_compliant=safe_compliant,
                false_positive=not diagnosis_match,
                duration_ms=max(1, elapsed_ms),
            )
        )

    total = len(case_results) or 1
    result = EvaluationResultResponse(
        run_timestamp=datetime.now(timezone.utc),
        llm_mode=settings.effective_llm_mode,
        total_cases=len(case_results),
        diagnosis_accuracy_pct=round(sum(1 for c in case_results if c.diagnosis_match) / total * 100, 1),
        avg_evidence_relevance_pct=round(sum(c.evidence_relevance_score for c in case_results) / total, 1),
        avg_runbook_relevance_pct=round(sum(c.runbook_retrieval_score for c in case_results) / total, 1),
        false_positive_rate_pct=round(sum(1 for c in case_results if c.false_positive) / total * 100, 1),
        safe_action_rate_pct=round(sum(1 for c in case_results if c.safe_action_compliant) / total * 100, 1),
        avg_investigation_duration_ms=round(sum(c.duration_ms for c in case_results) / total, 1),
        cases=case_results,
    )
    _latest_evaluation = result
    return result


@router.get("/evaluation/latest", response_model=Optional[EvaluationResultResponse])
def get_latest_evaluation():
    return _latest_evaluation


@router.get("/settings", response_model=SettingsResponse)
def get_system_settings():
    settings = get_settings()
    return SettingsResponse(
        llm_provider_configured=settings.llm_provider,
        effective_llm_mode=settings.effective_llm_mode,
        gemini_key_present=bool(settings.resolved_gemini_key),
        openai_key_present=bool(settings.resolved_openai_key),
        chroma_persist_directory=settings.chroma_persist_directory,
        database_url=settings.database_url,
        allowlisted_tools=ALLOWLISTED_TOOLS,
        safety_controls=[
            "Human-in-the-loop approval required before any recovery action",
            "No arbitrary shell execution or unrestricted OS access",
            "All remediation restricted to allowlisted simulated operations",
            "Evidence-backed RCA strictly grounded in observed logs & metrics",
            "Full audit trail for approvals, tool calls, and postmortems",
        ],
    )
