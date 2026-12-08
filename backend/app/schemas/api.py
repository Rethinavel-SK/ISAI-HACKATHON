from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=4)


class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=3)
    full_name: str = Field(..., min_length=2)
    password: str = Field(..., min_length=6)
    role: str = "Site Reliability Engineer"


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    is_active: bool

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class ServiceResponse(BaseModel):
    id: int
    name: str
    display_name: str
    description: str
    owner_team: str
    status: str
    availability_pct: float
    latency_ms: float
    error_rate_pct: float
    pool_utilization_pct: float
    cpu_pct: float
    memory_pct: float
    last_checked_at: datetime

    model_config = {"from_attributes": True}


class AlertResponse(BaseModel):
    id: int
    incident_id: int
    service_id: int
    source: str
    severity: str
    title: str
    metric_name: str
    metric_value: float
    threshold_value: float
    is_simulated: bool
    triggered_at: datetime

    model_config = {"from_attributes": True}


class LogEntryResponse(BaseModel):
    id: int
    incident_id: int
    service_id: int
    level: str
    message: str
    error_code: Optional[str] = None
    metadata_json: Dict[str, Any] = Field(default_factory=dict)
    is_simulated: bool
    timestamp: datetime

    model_config = {"from_attributes": True}


class AgentExecutionResponse(BaseModel):
    id: int
    incident_id: int
    agent_name: str
    step_order: int
    status: str
    input_summary: str
    output_summary: str
    structured_output: Dict[str, Any] = Field(default_factory=dict)
    tools_used: List[str] = Field(default_factory=list)
    llm_mode: str
    duration_ms: int
    started_at: datetime
    completed_at: datetime

    model_config = {"from_attributes": True}


class RecommendationResponse(BaseModel):
    id: int
    incident_id: int
    action_type: str
    title: str
    description: str
    risk_level: str
    risk_explanation: str
    expected_result: str
    verification_procedure: str
    rollback_guidance: str
    runbook_citations: List[Dict[str, Any]] = Field(default_factory=list)
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ApprovalRequest(BaseModel):
    decided_by: str = "SRE Operator"
    reason: str = ""
    recommendation_id: Optional[int] = None


class ApprovalResponse(BaseModel):
    id: int
    incident_id: int
    recommendation_id: Optional[int] = None
    decision: str
    decided_by: str
    reason: str
    decided_at: datetime

    model_config = {"from_attributes": True}


class RecoveryActionResponse(BaseModel):
    id: int
    incident_id: int
    tool_name: str
    status: str
    is_simulated: bool
    execution_log: str
    verification_result: Dict[str, Any] = Field(default_factory=dict)
    executed_at: datetime

    model_config = {"from_attributes": True}


class PostmortemResponse(BaseModel):
    id: int
    incident_id: int
    title: str
    summary: str
    root_cause: str
    timeline: List[Dict[str, Any]] = Field(default_factory=list)
    impact_assessment: str
    resolution_details: str
    preventive_actions: List[str] = Field(default_factory=list)
    created_at: datetime

    model_config = {"from_attributes": True}


class InvestigationMessageRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=1000)


class InvestigationMessageResponse(BaseModel):
    id: int
    incident_id: int
    role: str
    content: str
    cited_evidence: List[str] = Field(default_factory=list)
    llm_mode: str
    created_at: datetime

    model_config = {"from_attributes": True}


class SimulateIncidentRequest(BaseModel):
    scenario_type: str = Field(
        ...,
        pattern="^(db_pool_exhaustion|api_latency|service_unavailable)$",
    )
    service_name: Optional[str] = None
    auto_investigate: bool = True


class IncidentSummaryResponse(BaseModel):
    id: int
    incident_key: str
    title: str
    description: str
    scenario_type: str
    severity: str
    status: str
    is_simulated: bool
    service_id: int
    service_name: Optional[str] = None
    probable_root_cause: Optional[str] = None
    confidence_score: Optional[float] = None
    llm_mode: str
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class IncidentDetailResponse(IncidentSummaryResponse):
    supporting_evidence: List[str] = Field(default_factory=list)
    alternative_hypotheses: List[Dict[str, Any]] = Field(default_factory=list)
    investigation_summary: Optional[str] = None
    similar_incident_ids: List[int] = Field(default_factory=list)
    service: Optional[ServiceResponse] = None
    alerts: List[AlertResponse] = Field(default_factory=list)
    logs: List[LogEntryResponse] = Field(default_factory=list)
    agent_executions: List[AgentExecutionResponse] = Field(default_factory=list)
    recommendations: List[RecommendationResponse] = Field(default_factory=list)
    approvals: List[ApprovalResponse] = Field(default_factory=list)
    recovery_actions: List[RecoveryActionResponse] = Field(default_factory=list)
    postmortem: Optional[PostmortemResponse] = None
    chat_messages: List[InvestigationMessageResponse] = Field(default_factory=list)


class DashboardOverviewResponse(BaseModel):
    total_incidents: int
    active_incidents: int
    critical_incidents: int
    resolved_incidents: int
    healthy_services: int
    attention_services: int
    llm_mode: str
    severity_distribution: List[Dict[str, Any]]
    incident_trend: List[Dict[str, Any]]
    services: List[ServiceResponse]
    recent_incidents: List[IncidentSummaryResponse]
    recent_agent_activity: List[AgentExecutionResponse]


class RunbookResponse(BaseModel):
    id: int
    slug: str
    title: str
    category: str
    severity_scope: str
    content: str
    chunk_count: int
    updated_at: datetime

    model_config = {"from_attributes": True}


class RunbookSearchRequest(BaseModel):
    query: str = Field(..., min_length=2)
    top_k: int = Field(default=3, ge=1, le=8)


class RunbookChunkMatch(BaseModel):
    runbook_slug: str
    title: str
    category: str
    score: float
    excerpt: str


class EvaluationCaseResult(BaseModel):
    case_id: str
    scenario_type: str
    expected_root_cause: str
    predicted_root_cause: str
    diagnosis_match: bool
    evidence_relevance_score: float
    runbook_retrieval_score: float
    safe_action_compliant: bool
    false_positive: bool
    duration_ms: int


class EvaluationResultResponse(BaseModel):
    run_timestamp: datetime
    llm_mode: str
    total_cases: int
    diagnosis_accuracy_pct: float
    avg_evidence_relevance_pct: float
    avg_runbook_relevance_pct: float
    false_positive_rate_pct: float
    safe_action_rate_pct: float
    avg_investigation_duration_ms: float
    cases: List[EvaluationCaseResult]


class SettingsResponse(BaseModel):
    llm_provider_configured: str
    effective_llm_mode: str
    gemini_key_present: bool
    openai_key_present: bool
    chroma_persist_directory: str
    database_url: str
    allowlisted_tools: List[str]
    safety_controls: List[str]
