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
  Zap,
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
    return (
      <div className="py-12 text-center text-sm text-[#94A3B8]">
        Loading live operations telemetry...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card-surface p-6 text-sm text-[#EF4444]">
        {error || 'Unable to connect to backend API.'}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Operations Overview</h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            Real-time telemetry from FastAPI • Active LLM Mode:{' '}
            <span className="text-[#28D7E5] font-semibold uppercase">{data.llm_mode}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={loadDashboard}
          className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#131F31] border border-slate-800 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:border-slate-700"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Telemetry
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-sm text-[#EF4444]">
          {error}
        </div>
      )}

      {/* Quick Start Simulation Panel */}
      <div className="card-surface p-6 border-[#28D7E5]/25 bg-gradient-to-r from-[#131F31] to-[#101827]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#28D7E5]">
              <Zap className="w-3.5 h-3.5" />
              Interactive Demo Workflow
            </div>
            <h2 className="text-lg font-semibold text-[#F8FAFC]">
              Trigger a Simulated Incident
            </h2>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              Pick a failure scenario below. AgentOps AI will generate alerts and logs, run the
              4-agent investigation, and pause at the Human Approval Gate.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
            <button
              type="button"
              disabled={!!simulating}
              onClick={() => triggerScenario('db_pool_exhaustion')}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#28D7E5] text-[#080D19] text-xs font-semibold hover:bg-[#1BC2D0] transition-colors disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              {simulating === 'db_pool_exhaustion' ? 'Simulating...' : 'DB Pool Exhaustion'}
            </button>
            <button
              type="button"
              disabled={!!simulating}
              onClick={() => triggerScenario('api_latency')}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#080D19] border border-slate-700 text-xs font-semibold text-[#F8FAFC] hover:border-[#F59E0B]/60 transition-colors disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 text-[#F59E0B]" />
              {simulating === 'api_latency' ? 'Simulating...' : 'API Latency'}
            </button>
            <button
              type="button"
              disabled={!!simulating}
              onClick={() => triggerScenario('service_unavailable')}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#080D19] border border-slate-700 text-xs font-semibold text-[#F8FAFC] hover:border-[#EF4444]/60 transition-colors disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 text-[#EF4444]" />
              {simulating === 'service_unavailable' ? 'Simulating...' : 'HTTP 503 Outage'}
            </button>
          </div>
        </div>
      </div>

      {/* KPI Grid (2 clean rows of 3 cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {[
          { label: 'Total Incidents', sub: 'All recorded incidents', value: data.total_incidents, icon: Activity, color: 'text-[#F8FAFC]' },
          { label: 'Active Incidents', sub: 'Open or awaiting approval', value: data.active_incidents, icon: AlertTriangle, color: 'text-[#F59E0B]' },
          { label: 'Critical Incidents', sub: 'High-priority outages', value: data.critical_incidents, icon: Flame, color: 'text-[#EF4444]' },
          { label: 'Resolved Incidents', sub: 'Verified & closed', value: data.resolved_incidents, icon: CheckCircle2, color: 'text-[#22C55E]' },
          { label: 'Healthy Services', sub: 'Meeting SLA targets', value: data.healthy_services, icon: Server, color: 'text-[#22C55E]' },
          { label: 'Services Needing Attention', sub: 'Degraded or critical', value: data.attention_services, icon: Server, color: 'text-[#EF4444]' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="card-surface p-5 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#94A3B8]">{kpi.label}</p>
                <p className={`text-3xl font-bold ${kpi.color}`}>{kpi.value}</p>
                <p className="text-[11px] text-slate-500">{kpi.sub}</p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-[#080D19] border border-slate-800 flex items-center justify-center">
                <Icon className={`w-5 h-5 ${kpi.color}`} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-surface p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-[#F8FAFC]">Incident Trend</h3>
            <p className="text-xs text-[#94A3B8]">Detected vs. resolved incidents over time</p>
          </div>
          <div className="h-60">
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

        <div className="card-surface p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-[#F8FAFC]">Severity Distribution</h3>
            <p className="text-xs text-[#94A3B8]">Breakdown of incidents by severity level</p>
          </div>
          <div className="h-60">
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
        <div className="lg:col-span-5 card-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Service Health</h3>
            <Link to="/dashboard/services" className="text-xs font-medium text-[#28D7E5] hover:underline">
              View all →
            </Link>
          </div>
          <div className="space-y-3">
            {data.services.map((svc) => (
              <div
                key={svc.id}
                className="p-4 rounded-xl bg-[#080D19] border border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#F8FAFC] truncate">{svc.display_name}</p>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    Latency {svc.latency_ms}ms • DB Pool {svc.pool_utilization_pct}%
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full capitalize shrink-0 ${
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

        <div className="lg:col-span-7 card-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Recent Incidents</h3>
            <Link to="/dashboard/incidents" className="text-xs font-medium text-[#28D7E5] hover:underline">
              All incidents →
            </Link>
          </div>

          {data.recent_incidents.length === 0 ? (
            <div className="p-10 rounded-xl bg-[#080D19] border border-slate-800 text-center space-y-2">
              <p className="text-sm font-medium text-[#F8FAFC]">No incidents recorded yet</p>
              <p className="text-xs text-[#94A3B8]">
                Use one of the 3 simulation buttons at the top to test the full workflow.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.recent_incidents.map((inc) => (
                <Link
                  key={inc.id}
                  to={`/dashboard/incidents/${inc.id}`}
                  className="block p-4 rounded-xl bg-[#080D19] border border-slate-800 hover:border-[#28D7E5]/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-[#28D7E5]">{inc.incident_key}</span>
                        <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-slate-800 text-[#94A3B8]">
                          {inc.severity}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[#F8FAFC] truncate">{inc.title}</p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`text-xs font-medium px-3 py-1 rounded-full ${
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
      <div className="card-surface p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Bot className="w-5 h-5 text-[#28D7E5]" />
          <div>
            <h3 className="text-base font-semibold">Recent AI Agent Activity</h3>
            <p className="text-xs text-[#94A3B8]">Latest diagnostic steps executed by the LangGraph pipeline</p>
          </div>
        </div>
        {data.recent_agent_activity.length === 0 ? (
          <p className="text-xs text-[#94A3B8]">
            No agent executions yet. Simulate an incident to observe live multi-agent collaboration.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.recent_agent_activity.slice(0, 6).map((act) => (
              <div key={act.id} className="p-4 rounded-xl bg-[#080D19] border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#28D7E5]">{act.agent_name}</span>
                  <span className="text-[11px] font-mono text-[#94A3B8]">{act.duration_ms}ms</span>
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed">{act.output_summary}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
