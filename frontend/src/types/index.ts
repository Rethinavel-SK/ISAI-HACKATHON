export interface User {
  id: number;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
}

export interface ServiceItem {
  id: number;
  name: string;
  display_name: string;
  description: string;
  owner_team: string;
  status: 'healthy' | 'degraded' | 'critical' | string;
  availability_pct: number;
  latency_ms: number;
  error_rate_pct: number;
  pool_utilization_pct: number;
  cpu_pct: number;
  memory_pct: number;
  last_checked_at: string;
}

export interface AlertItem {
  id: number;
  incident_id: number;
  service_id: number;
  source: string;
  severity: string;
  title: string;
  metric_name: string;
  metric_value: number;
  threshold_value: number;
  is_simulated: boolean;
  triggered_at: string;
}

export interface LogEntryItem {
  id: number;
  incident_id: number;
  service_id: number;
  level: string;
  message: string;
  error_code?: string;
  metadata_json: Record<string, unknown>;
  is_simulated: boolean;
  timestamp: string;
}

export interface AgentExecutionItem {
  id: number;
  incident_id: number;
  agent_name: string;
  step_order: number;
  status: string;
  input_summary: string;
  output_summary: string;
  structured_output: Record<string, unknown>;
  tools_used: string[];
  llm_mode: string;
  duration_ms: number;
  started_at: string;
  completed_at: string;
}

export interface RunbookCitation {
  runbook_slug: string;
  title: string;
  category: string;
  score: number;
  excerpt: string;
}

export interface RecommendationItem {
  id: number;
  incident_id: number;
  action_type: string;
  title: string;
  description: string;
  risk_level: string;
  risk_explanation: string;
  expected_result: string;
  verification_procedure: string;
  rollback_guidance: string;
  runbook_citations: RunbookCitation[];
  status: string;
  created_at: string;
}

export interface ApprovalItem {
  id: number;
  incident_id: number;
  recommendation_id?: number;
  decision: string;
  decided_by: string;
  reason: string;
  decided_at: string;
}

export interface RecoveryActionItem {
  id: number;
  incident_id: number;
  tool_name: string;
  status: string;
  is_simulated: boolean;
  execution_log: string;
  verification_result: Record<string, unknown>;
  executed_at: string;
}

export interface PostmortemItem {
  id: number;
  incident_id: number;
  title: string;
  summary: string;
  root_cause: string;
  timeline: { timestamp: string; event: string }[];
  impact_assessment: string;
  resolution_details: string;
  preventive_actions: string[];
  created_at: string;
}

export interface InvestigationMessageItem {
  id: number;
  incident_id: number;
  role: 'user' | 'assistant' | string;
  content: string;
  cited_evidence: string[];
  llm_mode: string;
  created_at: string;
}

export interface IncidentSummary {
  id: number;
  incident_key: string;
  title: string;
  description: string;
  scenario_type: string;
  severity: string;
  status: string;
  is_simulated: boolean;
  service_id: number;
  service_name?: string;
  probable_root_cause?: string;
  confidence_score?: number;
  llm_mode: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
}

export interface IncidentDetail extends IncidentSummary {
  supporting_evidence: string[];
  alternative_hypotheses: { hypothesis: string; likelihood: string }[];
  investigation_summary?: string;
  similar_incident_ids: number[];
  service?: ServiceItem;
  alerts: AlertItem[];
  logs: LogEntryItem[];
  agent_executions: AgentExecutionItem[];
  recommendations: RecommendationItem[];
  approvals: ApprovalItem[];
  recovery_actions: RecoveryActionItem[];
  postmortem?: PostmortemItem;
  chat_messages: InvestigationMessageItem[];
}

export interface DashboardOverview {
  total_incidents: number;
  active_incidents: number;
  critical_incidents: number;
  resolved_incidents: number;
  healthy_services: number;
  attention_services: number;
  llm_mode: string;
  severity_distribution: { severity: string; count: number }[];
  incident_trend: { time: string; incidents: number; resolved: number }[];
  services: ServiceItem[];
  recent_incidents: IncidentSummary[];
  recent_agent_activity: AgentExecutionItem[];
}

export interface RunbookItem {
  id: number;
  slug: string;
  title: string;
  category: string;
  severity_scope: string;
  content: string;
  chunk_count: number;
  updated_at: string;
}

export interface EvaluationCaseResult {
  case_id: string;
  scenario_type: string;
  expected_root_cause: string;
  predicted_root_cause: string;
  diagnosis_match: boolean;
  evidence_relevance_score: number;
  runbook_retrieval_score: number;
  safe_action_compliant: boolean;
  false_positive: boolean;
  duration_ms: number;
}

export interface EvaluationResult {
  run_timestamp: string;
  llm_mode: string;
  total_cases: number;
  diagnosis_accuracy_pct: number;
  avg_evidence_relevance_pct: number;
  avg_runbook_relevance_pct: number;
  false_positive_rate_pct: number;
  safe_action_rate_pct: number;
  avg_investigation_duration_ms: number;
  cases: EvaluationCaseResult[];
}

export interface SystemSettings {
  llm_provider_configured: string;
  effective_llm_mode: string;
  gemini_key_present: boolean;
  openai_key_present: boolean;
  chroma_persist_directory: string;
  database_url: string;
  allowlisted_tools: string[];
  safety_controls: string[];
}
