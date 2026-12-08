import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Flame,
  Play,
  RefreshCw,
  Server,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { DashboardOverview } from '../types';

export const DashboardOverviewPage: React.FC = () => {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState<string | null>(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loadDashboard = async () => {
    try {
      const res = await api.getDashboard();
      setData(res);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const triggerScenario = async (
    scenario: 'db_pool_exhaustion' | 'api_latency' | 'service_unavailable'
  ) => {
    setSimulating(scenario);
    try {
      const created = await api.simulateIncident(scenario, true);
      navigate(`/dashboard/incidents/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Simulation failed');
      setSimulating(null);
    }
  };

  if (loading) {
    return <div className="text-sm text-[#94A3B8]">Loading live operations telemetry...</div>;
  }

  if (!data) {
    return (
      <div className="card-surface p-6 text-sm text-[#EF4444]">
        {error || 'Unable to connect to backend API.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Quick Simulation Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Operations Overview</h1>
          <p className="text-sm text-[#94A3B8]">
            Live telemetry from FastAPI backend • Mode:{' '}
            <span className="text-[#28D7E5] font-medium uppercase">{data.llm_mode}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!!simulating}
            onClick={() => triggerScenario('db_pool_exhaustion')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#131F31] border border-[#28D7E5]/40 text-xs font-semibold text-[#28D7E5] hover:bg-[#28D7E5]/10 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            {simulating === 'db_pool_exhaustion' ? 'Running...' : 'Simulate DB Pool Exhaustion'}
          </button>
          <button
            type="button"
            disabled={!!simulating}
            onClick={() => triggerScenario('api_latency')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#131F31] border border-slate-700 text-xs font-semibold text-[#F8FAFC] hover:border-[#F59E0B]/50 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 text-[#F59E0B]" />
            {simulating === 'api_latency' ? 'Running...' : 'Simulate API Latency'}
          </button>
          <button
            type="button"
            disabled={!!simulating}
            onClick={() => triggerScenario('service_unavailable')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#131F31] border border-slate-700 text-xs font-semibold text-[#F8FAFC] hover:border-[#EF4444]/50 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 text-[#EF4444]" />
            {simulating === 'service_unavailable' ? 'Running...' : 'Simulate HTTP 503'}
          </button>
          <button
            type="button"
            onClick={loadDashboard}
            className="p-2 rounded-xl bg-[#131F31] border border-slate-800 text-[#94A3B8] hover:text-[#F8FAFC]"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#EF4444]">
          {error}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Incidents', value: data.total_incidents, icon: Activity, color: 'text-[#F8FAFC]' },
          { label: 'Active Incidents', value: data.active_incidents, icon: AlertTriangle, color: 'text-[#F59E0B]' },
          { label: 'Critical Incidents', value: data.critical_incidents, icon: Flame, color: 'text-[#EF4444]' },
          { label: 'Resolved Incidents', value: data.resolved_incidents, icon: CheckCircle2, color: 'text-[#22C55E]' },
          { label: 'Healthy Services', value: data.healthy_services, icon: Server, color: 'text-[#22C55E]' },
          { label: 'Needs Attention', value: data.attention_services, icon: Server, color: 'text-[#EF4444]' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="card-surface p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#94A3B8]">{kpi.label}</span>
                <Icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
              <p className={`text-2xl font-bold ${kpi.color}`}>{kpi.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-surface p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC] mb-4">Incident Trend</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.incident_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="time" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101827',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="incidents"
                  stroke="#28D7E5"
                  fill="#28D7E5"
                  fillOpacity={0.18}
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  stroke="#22C55E"
                  fill="#22C55E"
                  fillOpacity={0.15}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC] mb-4">Severity Distribution</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.severity_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="severity" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101827',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#14B8A6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Service Health + Recent Incidents */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 card-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Service Health Overview</h3>
            <Link to="/dashboard/services" className="text-xs text-[#28D7E5] hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {data.services.map((svc) => (
              <div
                key={svc.id}
                className="p-3.5 rounded-xl bg-[#080D19] border border-slate-800 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-[#F8FAFC]">{svc.display_name}</p>
                  <p className="text-xs text-[#94A3B8]">
                    Latency {svc.latency_ms}ms • Pool {svc.pool_utilization_pct}%
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
                    svc.status === 'healthy'
                      ? 'bg-[#22C55E]/15 text-[#22C55E]'
                      : svc.status === 'degraded'
                      ? 'bg-[#F59E0B]/15 text-[#F59E0B]'
                      : 'bg-[#EF4444]/15 text-[#EF4444]'
                  }`}
                >
                  {svc.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 card-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Recent Incidents</h3>
            <Link to="/dashboard/incidents" className="text-xs text-[#28D7E5] hover:underline">
              All incidents
            </Link>
          </div>

          {data.recent_incidents.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#080D19] border border-slate-800 text-center space-y-2">
              <p className="text-sm text-[#94A3B8]">No incidents recorded yet.</p>
              <p className="text-xs text-[#94A3B8]">
                Use the simulation buttons above to trigger an incident and launch the LangGraph AI pipeline.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.recent_incidents.map((inc) => (
                <Link
                  key={inc.id}
                  to={`/dashboard/incidents/${inc.id}`}
                  className="block p-3.5 rounded-xl bg-[#080D19] border border-slate-800 hover:border-[#28D7E5]/40 transition-colors"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-[#28D7E5]">{inc.incident_key}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-[#94A3B8]">
                          {inc.severity}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[#F8FAFC] truncate mt-1">
                        {inc.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full ${
                          inc.status === 'resolved'
                            ? 'bg-[#22C55E]/15 text-[#22C55E]'
                            : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                        }`}
                      >
                        {inc.status}
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#94A3B8]" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent AI Agent Activity */}
      <div className="card-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Bot className="w-4 h-4 text-[#28D7E5]" />
          <h3 className="text-sm font-semibold">Recent AI Agent Activity</h3>
        </div>
        {data.recent_agent_activity.length === 0 ? (
          <p className="text-xs text-[#94A3B8]">No agent executions yet. Simulate an incident to observe live multi-agent collaboration.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.recent_agent_activity.slice(0, 6).map((act) => (
              <div key={act.id} className="p-3.5 rounded-xl bg-[#080D19] border border-slate-800 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#28D7E5]">{act.agent_name}</span>
                  <span className="text-[11px] text-[#94A3B8]">{act.duration_ms}ms</span>
                </div>
                <p className="text-xs text-[#94A3B8] line-clamp-2">{act.output_summary}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
