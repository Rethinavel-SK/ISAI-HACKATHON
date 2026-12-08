import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bot,
  CheckCircle2,
  Cpu,
  FileText,
  MessageSquare,
  Play,
  RefreshCw,
  Send,
  ShieldCheck,
  Terminal,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { IncidentDetail } from '../types';

type DetailTab = 'agents' | 'logs' | 'chat' | 'recovery';

export const IncidentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [incident, setIncident] = useState<IncidentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<DetailTab>('agents');

  const loadIncident = async () => {
    setLoading(true);
    try {
      if (id) {
        const res = await api.getIncident(Number(id));
        setIncident(res);
      } else {
        const all = await api.getIncidents();
        if (all.length > 0) {
          const res = await api.getIncident(all[0].id);
          setIncident(res);
        } else {
          setIncident(null);
        }
      }
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load incident');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIncident();
  }, [id]);

  const handleReinvestigate = async () => {
    if (!incident) return;
    setBusy(true);
    try {
      const updated = await api.investigateIncident(incident.id);
      setIncident(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Investigation failed');
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = async (recId?: number) => {
    if (!incident) return;
    setBusy(true);
    try {
      const updated = await api.approveRecovery(
        incident.id,
        user?.full_name || 'SRE Operator',
        'Approved via Human-in-the-Loop console',
        recId
      );
      setIncident(updated);
      setActiveTab('recovery');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approval failed');
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (!incident) return;
    setBusy(true);
    try {
      const updated = await api.rejectRecovery(
        incident.id,
        user?.full_name || 'SRE Operator',
        'Rejected by operator for manual review'
      );
      setIncident(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rejection failed');
    } finally {
      setBusy(false);
    }
  };

  const handleAskChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incident || !question.trim()) return;
    setChatBusy(true);
    try {
      await api.chatWithInvestigation(incident.id, question.trim());
      setQuestion('');
      const refreshed = await api.getIncident(incident.id);
      setIncident(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Chat failed');
    } finally {
      setChatBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-[#94A3B8]">
        Loading AI investigation workspace...
      </div>
    );
  }

  if (!incident) {
    return (
      <div className="card-surface p-10 text-center space-y-4">
        <Cpu className="w-10 h-10 text-[#28D7E5] mx-auto" />
        <h2 className="text-lg font-semibold">No Active Investigation Selected</h2>
        <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
          Simulate an incident to watch the LangGraph multi-agent system investigate logs, retrieve
          ChromaDB runbooks, and propose a human-approved recovery.
        </p>
        <button
          type="button"
          onClick={async () => {
            const sim = await api.simulateIncident('db_pool_exhaustion', true);
            navigate(`/dashboard/incidents/${sim.id}`);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#28D7E5] text-[#080D19] text-sm font-semibold"
        >
          <Play className="w-4 h-4" /> Simulate DB Pool Exhaustion
        </button>
      </div>
    );
  }

  const pendingRec = incident.recommendations.find((r) => r.status === 'pending');
  const latestRec = pendingRec || incident.recommendations[incident.recommendations.length - 1];

  const isResolved = incident.status === 'resolved';
  const isAwaiting = incident.status === 'awaiting_approval';

  const stepper = [
    { num: 1, label: 'Incident Detected', done: true },
    { num: 2, label: 'AI Investigation', done: incident.agent_executions.length >= 4 },
    { num: 3, label: 'Human Approval', done: isResolved || incident.status === 'rejected', active: isAwaiting },
    { num: 4, label: 'Verified & Postmortem', done: isResolved },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-[#131F31] border border-[#28D7E5]/30 text-[#28D7E5]">
              {incident.incident_key}
            </span>
            {incident.is_simulated && (
              <span className="text-xs px-2.5 py-1 rounded-lg bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30">
                SIMULATED
              </span>
            )}
            <span
              className={`text-xs px-2.5 py-1 rounded-lg font-semibold uppercase ${
                isResolved
                  ? 'bg-[#22C55E]/15 text-[#22C55E]'
                  : 'bg-[#28D7E5]/15 text-[#28D7E5]'
              }`}
            >
              {incident.status.replace('_', ' ')}
            </span>
            <span className="text-xs text-[#94A3B8]">
              LLM: <strong className="text-[#28D7E5] uppercase">{incident.llm_mode}</strong>
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{incident.title}</h1>
          <p className="text-sm text-[#94A3B8]">{incident.description}</p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={handleReinvestigate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#131F31] border border-slate-700 text-xs font-semibold hover:border-[#28D7E5]/50 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            Re-run Investigation
          </button>
          <Link
            to="/dashboard/incidents"
            className="px-4 py-2.5 rounded-xl bg-[#131F31] border border-slate-800 text-xs text-[#94A3B8] hover:text-[#F8FAFC]"
          >
            All Incidents
          </Link>
        </div>
      </div>

      {/* Clear 4-Step Progress Bar */}
      <div className="card-surface p-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stepper.map((st) => (
            <div
              key={st.num}
              className={`p-3.5 rounded-xl border flex items-center gap-3 ${
                st.active
                  ? 'bg-[#28D7E5]/10 border-[#28D7E5]/50'
                  : st.done
                  ? 'bg-[#22C55E]/10 border-[#22C55E]/30'
                  : 'bg-[#080D19] border-slate-800'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                  st.done
                    ? 'bg-[#22C55E] text-[#080D19]'
                    : st.active
                    ? 'bg-[#28D7E5] text-[#080D19]'
                    : 'bg-slate-800 text-[#94A3B8]'
                }`}
              >
                {st.num}
              </div>
              <span className="text-xs font-semibold text-[#F8FAFC]">{st.label}</span>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-sm text-[#EF4444]">
          {error}
        </div>
      )}

      {/* Primary Section: Root Cause + Human Approval Gate */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 card-surface p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#28D7E5]" />
              Root Cause Diagnosis
            </h2>
            {incident.confidence_score !== undefined && incident.confidence_score !== null && (
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#22C55E]/15 text-[#22C55E]">
                {Math.round(incident.confidence_score * 100)}% Confidence
              </span>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#080D19] border border-slate-800 space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
              Probable Root Cause
            </p>
            <p className="text-sm font-semibold text-[#F8FAFC] leading-relaxed">
              {incident.probable_root_cause || 'Pending investigation'}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#94A3B8]">Supporting Evidence</p>
            <ul className="space-y-2">
              {incident.supporting_evidence.map((ev, idx) => (
                <li key={idx} className="text-xs text-[#F8FAFC] flex items-start gap-2.5 leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-[#22C55E] mt-0.5 shrink-0" />
                  <span>{ev}</span>
                </li>
              ))}
            </ul>
          </div>

          {incident.alternative_hypotheses.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#94A3B8]">Alternative Hypotheses</p>
              <div className="space-y-2">
                {incident.alternative_hypotheses.map((hyp, i) => (
                  <div
                    key={i}
                    className="text-xs px-3.5 py-2.5 rounded-xl bg-[#080D19] border border-slate-800 flex items-center justify-between gap-2"
                  >
                    <span className="text-[#94A3B8]">{hyp.hypothesis}</span>
                    <span className="text-[11px] uppercase font-semibold text-[#F59E0B] shrink-0">
                      {hyp.likelihood}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {incident.similar_incident_ids.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[#28D7E5]/10 border border-[#28D7E5]/30 text-xs text-[#28D7E5]">
              Incident Memory matched {incident.similar_incident_ids.length} similar past
              incident(s).
            </div>
          )}
        </div>

        {/* Human Approval Gate */}
        <div className="lg:col-span-6 card-surface p-6 space-y-5 border-[#28D7E5]/30">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#28D7E5]" />
              Human-in-the-Loop Approval Gate
            </h2>
            {latestRec && (
              <span className="text-xs uppercase font-semibold px-3 py-1 rounded-full bg-[#F59E0B]/15 text-[#F59E0B]">
                Risk: {latestRec.risk_level}
              </span>
            )}
          </div>

          {latestRec ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#080D19] border border-slate-800 space-y-1.5">
                <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
                  Recommended Allowlisted Action
                </p>
                <p className="text-sm font-semibold text-[#F8FAFC]">{latestRec.title}</p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">{latestRec.description}</p>
                <code className="inline-block mt-1 text-[11px] px-2.5 py-1 rounded bg-[#131F31] text-[#28D7E5]">
                  {latestRec.action_type}()
                </code>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#080D19] border border-slate-800 space-y-1">
                  <p className="font-semibold text-[#F8FAFC]">Expected Result</p>
                  <p className="text-[#94A3B8] leading-relaxed">{latestRec.expected_result}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#080D19] border border-slate-800 space-y-1">
                  <p className="font-semibold text-[#F8FAFC]">Verification Plan</p>
                  <p className="text-[#94A3B8] leading-relaxed">{latestRec.verification_procedure}</p>
                </div>
              </div>

              {latestRec.runbook_citations.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#94A3B8]">Cited Runbooks (ChromaDB RAG)</p>
                  <div className="space-y-2">
                    {latestRec.runbook_citations.map((cit) => (
                      <div
                        key={cit.runbook_slug}
                        className="px-3.5 py-2.5 rounded-xl bg-[#080D19] border border-slate-800 text-xs flex items-center justify-between"
                      >
                        <span className="text-[#F8FAFC]">{cit.title}</span>
                        <span className="text-[#14B8A6] font-mono">
                          {(cit.score * 100).toFixed(0)}% match
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {latestRec.status === 'pending' ? (
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleApprove(latestRec.id)}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#22C55E] text-[#080D19] font-semibold text-sm hover:bg-[#16A34A] disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    APPROVE ACTION
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleReject}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#EF4444] font-semibold text-sm hover:bg-[#EF4444]/25 disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    REJECT ACTION
                  </button>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/30 text-xs text-[#22C55E]">
                  Action status: <strong className="uppercase">{latestRec.status}</strong>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-[#94A3B8]">No recommendation generated yet.</p>
          )}
        </div>
      </div>

      {/* Organized Detail Tabs */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-slate-800 px-4 sm:px-6 flex flex-wrap gap-2 bg-[#101827]">
          {[
            { id: 'agents', label: `AI Agent Steps (${incident.agent_executions.length})`, icon: Bot },
            { id: 'logs', label: `Alerts & Logs (${incident.alerts.length + incident.logs.length})`, icon: Terminal },
            { id: 'chat', label: 'AI Investigation Chat', icon: MessageSquare },
            { id: 'recovery', label: 'Recovery & Postmortem', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as DetailTab)}
                className={`inline-flex items-center gap-2 px-4 py-3.5 text-xs font-semibold border-b-2 transition-colors ${
                  active
                    ? 'border-[#28D7E5] text-[#28D7E5]'
                    : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {activeTab === 'agents' && (
            <div className="space-y-3">
              {incident.agent_executions.map((ex) => (
                <div
                  key={ex.id}
                  className="p-4 rounded-xl bg-[#080D19] border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#28D7E5]/15 text-[#28D7E5]">
                        Step {ex.step_order}
                      </span>
                      <h3 className="text-sm font-semibold text-[#F8FAFC]">{ex.agent_name}</h3>
                    </div>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">{ex.output_summary}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {ex.tools_used.map((t) => (
                      <code
                        key={t}
                        className="text-[11px] px-2.5 py-1 rounded bg-[#131F31] border border-slate-800 text-[#14B8A6]"
                      >
                        {t}
                      </code>
                    ))}
                    <span className="text-xs font-mono text-[#22C55E] ml-1">{ex.duration_ms}ms</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {incident.alerts.map((a) => (
                <div
                  key={`a-${a.id}`}
                  className="p-3.5 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs flex items-center justify-between"
                >
                  <span className="font-semibold text-[#EF4444]">{a.title}</span>
                  <span className="font-mono text-[#F8FAFC]">
                    {a.metric_name}: {a.metric_value} (threshold {a.threshold_value})
                  </span>
                </div>
              ))}
              {incident.logs.map((l) => (
                <div
                  key={l.id}
                  className="p-3 rounded-xl bg-[#080D19] border border-slate-800 text-xs font-mono leading-relaxed"
                >
                  <span className="text-[#F59E0B]">[{l.level}]</span>{' '}
                  <span className="text-[#28D7E5]">{l.error_code}</span>{' '}
                  <span className="text-[#94A3B8]">{l.message}</span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="space-y-4">
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {incident.chat_messages.length === 0 ? (
                  <p className="text-xs text-[#94A3B8]">
                    Ask a question about this incident (for example: &ldquo;Why does the AI believe
                    this is a database connection issue?&rdquo;).
                  </p>
                ) : (
                  incident.chat_messages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-4 rounded-xl text-xs space-y-1.5 ${
                        m.role === 'user'
                          ? 'bg-[#28D7E5]/10 border border-[#28D7E5]/30 text-[#F8FAFC]'
                          : 'bg-[#080D19] border border-slate-800 text-[#94A3B8]'
                      }`}
                    >
                      <p className="font-semibold text-[11px] uppercase text-[#28D7E5]">{m.role}</p>
                      <p className="leading-relaxed">{m.content}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAskChat} className="flex gap-3">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask about evidence, logs, or root cause..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#080D19] border border-slate-700 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#28D7E5]"
                />
                <button
                  type="submit"
                  disabled={chatBusy || !question.trim()}
                  className="px-5 py-2.5 rounded-xl bg-[#28D7E5] text-[#080D19] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" /> Ask
                </button>
              </form>
            </div>
          )}

          {activeTab === 'recovery' && (
            <div className="space-y-6">
              {incident.recovery_actions.length === 0 && !incident.postmortem ? (
                <p className="text-xs text-[#94A3B8]">
                  No recovery executed yet. Approve the recommended action above to run simulated
                  remediation, verify service health, and generate the postmortem.
                </p>
              ) : (
                <>
                  {incident.recovery_actions.map((act) => (
                    <div
                      key={act.id}
                      className="p-4 rounded-xl bg-[#080D19] border border-slate-800 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <code className="text-[#28D7E5]">{act.tool_name}()</code>
                        <span className="px-2.5 py-0.5 rounded bg-[#22C55E]/15 text-[#22C55E] uppercase font-semibold">
                          {act.status}
                        </span>
                      </div>
                      <p className="text-[#94A3B8] leading-relaxed">{act.execution_log}</p>
                    </div>
                  ))}

                  {incident.postmortem && (
                    <div className="p-5 rounded-xl bg-[#080D19] border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-[#F8FAFC]">
                          {incident.postmortem.title}
                        </h3>
                        <Link
                          to="/dashboard/postmortems"
                          className="text-xs text-[#28D7E5] hover:underline"
                        >
                          All Postmortems →
                        </Link>
                      </div>
                      <p className="text-xs text-[#94A3B8] leading-relaxed">
                        {incident.postmortem.summary}
                      </p>
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-[#F8FAFC]">Preventive Actions</p>
                        <ul className="space-y-1 text-xs text-[#94A3B8]">
                          {incident.postmortem.preventive_actions.map((pa, i) => (
                            <li key={i}>• {pa}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
