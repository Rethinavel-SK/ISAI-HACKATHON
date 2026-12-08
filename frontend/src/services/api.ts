import type {
  AgentExecutionItem,
  DashboardOverview,
  EvaluationResult,
  IncidentDetail,
  IncidentSummary,
  InvestigationMessageItem,
  PostmortemItem,
  RunbookCitation,
  RunbookItem,
  ServiceItem,
  SystemSettings,
  User,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('agentops_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) {
        message = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string; service: string; version: string; llm_mode: string }>('/api/health'),
  login: (email: string, password: string) =>
    request<{ access_token: string; token_type: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, full_name: string, password: string) =>
    request<{ access_token: string; token_type: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, full_name, password }),
    }),
  me: () => request<User>('/api/auth/me'),

  getDashboard: () => request<DashboardOverview>('/api/dashboard'),
  getIncidents: () => request<IncidentSummary[]>('/api/incidents'),
  getIncident: (id: number) => request<IncidentDetail>(`/api/incidents/${id}`),
  simulateIncident: (scenario_type: 'db_pool_exhaustion' | 'api_latency' | 'service_unavailable', auto_investigate = true) =>
    request<IncidentDetail>('/api/incidents/simulate', {
      method: 'POST',
      body: JSON.stringify({ scenario_type, auto_investigate }),
    }),
  investigateIncident: (id: number) =>
    request<IncidentDetail>(`/api/incidents/${id}/investigate`, { method: 'POST' }),
  approveRecovery: (id: number, decided_by: string, reason: string, recommendation_id?: number) =>
    request<IncidentDetail>(`/api/incidents/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ decided_by, reason, recommendation_id }),
    }),
  rejectRecovery: (id: number, decided_by: string, reason: string) =>
    request<IncidentDetail>(`/api/incidents/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ decided_by, reason }),
    }),
  verifyIncident: (id: number) =>
    request<Record<string, unknown>>(`/api/incidents/${id}/verify`, { method: 'POST' }),
  getIncidentAgents: (id: number) =>
    request<AgentExecutionItem[]>(`/api/incidents/${id}/agents`),
  chatWithInvestigation: (id: number, question: string) =>
    request<InvestigationMessageItem>(`/api/incidents/${id}/chat`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),

  getServices: () => request<ServiceItem[]>('/api/services'),
  getRunbooks: () => request<RunbookItem[]>('/api/runbooks'),
  searchRunbooks: (query: string, top_k = 3) =>
    request<RunbookCitation[]>('/api/runbooks/search', {
      method: 'POST',
      body: JSON.stringify({ query, top_k }),
    }),
  getPostmortems: () => request<PostmortemItem[]>('/api/postmortems'),
  runEvaluation: () => request<EvaluationResult>('/api/evaluation/run', { method: 'POST' }),
  getLatestEvaluation: () => request<EvaluationResult | null>('/api/evaluation/latest'),
  getSettings: () => request<SystemSettings>('/api/settings'),
};
