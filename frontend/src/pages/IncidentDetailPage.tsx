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
    return <p className="text-sm text-[#94A3B8]">Loading AI investigation workspace...</p>;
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono px-2.5 py-1 rounded bg-[#131F31] border border-[#28D7E5]/30 text-[#28D7E5]">
              {incident.incident_key}
            </span>
            {incident.is_simulated && (
              <span className="text-xs px-2.5 py-1 rounded bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30">
                SIMULATED DATA
              </span>
            )}
            <span className="text-xs px-2.5 py-1 rounded bg-slate-800 text-[#F8FAFC] uppercase">
              {incident.status}
            </span>
            <span className="text-xs text-[#94A3B8]">
              LLM Mode: <strong className="text-[#28D7E5] uppercase">{incident.llm_mode}</strong>
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{incident.title}</h1>
          <p className="text-sm text-[#94A3B8]">{incident.description}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={handleReinvestigate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#131F31] border border-slate-700 text-xs font-semibold hover:border-[#28D7E5]/50 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            Re-run Investigation
          </button>
          <Link
            to="/dashboard/incidents"
            className="px-4 py-2 rounded-xl bg-[#131F31] border border-slate-800 text-xs text-[#94A3B8] hover:text-[#F8FAFC]"
          >
            All Incidents
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#EF4444]">
          {error}
        </div>
      )}

      {/* Multi-Agent Execution Timeline */}
      <div className="card-surface p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-[#28D7E5]" />
            <h2 className="text-base font-semibold">LangGraph Multi-Agent Pipeline</h2>
          </div>
          <span className="text-xs text-[#94A3B8]">
            {incident.agent_executions.length} agent step(s) executed
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {incident.agent_executions.map((ex) => (
            <div key={ex.id} className="p-4 rounded-xl bg-[#080D19] border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-[#28D7E5]">Step {ex.step_order}</span>
                <span className="text-[11px] text-[#22C55E]">{ex.duration_ms}ms</span>
              </div>
              <h3 className="text-sm font-semibold text-[#F8FAFC]">{ex.agent_name}</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{ex.output_summary}</p>
              <div className="flex flex-wrap gap-1 pt-1">
                {ex.tools_used.map((t) => (
                  <code
                    key={t}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-[#131F31] text-[#14B8A6]"
                  >
                    {t}
                  </code>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RCA + Human Approval Gate */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* RCA Card */}
        <div className="lg:col-span-6 card-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#28D7E5]" />
              Root Cause Analysis
            </h2>
            {incident.confidence_score !== undefined && incident.confidence_score !== null && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#22C55E]/15 text-[#22C55E]">
                {Math.round(incident.confidence_score * 100)}% Confidence
              </span>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#080D19] border border-slate-800">
            <p className="text-xs uppercase tracking-wider text-[#94A3B8] mb-1">
              Probable Root Cause
            </p>
            <p className="text-sm font-semibold text-[#F8FAFC]">
              {incident.probable_root_cause || 'Pending investigation'}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#94A3B8] mb-2">Supporting Evidence</p>
            <ul className="space-y-1.5">
              {incident.supporting_evidence.map((ev, idx) => (
                <li key={idx} className="text-xs text-[#F8FAFC] flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E] mt-0.5 shrink-0" />
                  <span>{ev}</span>
                </li>
              ))}
            </ul>
          </div>

          {incident.alternative_hypotheses.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[#94A3B8] mb-2">Alternative Hypotheses</p>
              <div className="space-y-1.5">
                {incident.alternative_hypotheses.map((hyp, i) => (
                  <div
                    key={i}
                    className="text-xs px-3 py-2 rounded-lg bg-[#080D19] border border-slate-800 flex items-center justify-between"
                  >
                    <span className="text-[#94A3B8]">{hyp.hypothesis}</span>
                    <span className="text-[11px] uppercase text-[#F59E0B]">{hyp.likelihood}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {incident.similar_incident_ids.length > 0 && (
            <div className="p-3 rounded-xl bg-[#28D7E5]/10 border border-[#28D7E5]/30 text-xs text-[#28D7E5]">
              Incident Memory: Matched {incident.similar_incident_ids.length} similar historical
              incident(s) (IDs: {incident.similar_incident_ids.join(', ')}).
            </div>
          )}
        </div>

        {/* Human Approval Gate */}
        <div className="lg:col-span-6 card-surface p-6 space-y-4 border-[#28D7E5]/30">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#28D7E5]" />
              Human-in-the-Loop Approval Gate
            </h2>
            {latestRec && (
              <span className="text-xs uppercase px-2.5 py-1 rounded-full bg-[#F59E0B]/15 text-[#F59E0B]">
                Risk: {latestRec.risk_level}
              </span>
            )}
          </div>

          {latestRec ? (
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-[#080D19] border border-slate-800 space-y-1.5">
                <p className="text-xs text-[#94A3B8]">Recommended Allowlisted Action</p>
                <p className="text-sm font-semibold text-[#F8FAFC]">{latestRec.title}</p>
                <p className="text-xs text-[#94A3B8]">{latestRec.description}</p>
                <code className="inline-block mt-1 text-[11px] px-2 py-0.5 rounded bg-[#131F31] text-[#28D7E5]">
                  {latestRec.action_type}()
                </code>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#080D19] border border-slate-800">
                  <p className="font-semibold text-[#F8FAFC] mb-1">Expected Result</p>
                  <p className="text-[#94A3B8]">{latestRec.expected_result}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#080D19] border border-slate-800">
                  <p className="font-semibold text-[#F8FAFC] mb-1">Verification Procedure</p>
                  <p className="text-[#94A3B8]">{latestRec.verification_procedure}</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#080D19] border border-slate-800 text-xs">
                <p className="font-semibold text-[#F8FAFC] mb-1">Rollback Guidance</p>
                <p className="text-[#94A3B8]">{latestRec.rollback_guidance}</p>
              </div>

              {latestRec.runbook_citations.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#94A3B8] mb-1.5">
                    RAG Runbook Citations
                  </p>
                  <div className="space-y-1.5">
                    {latestRec.runbook_citations.map((cit) => (
                      <div
                        key={cit.runbook_slug}
                        className="p-2.5 rounded-lg bg-[#080D19] border border-slate-800 text-xs flex items-center justify-between"
                      >
                        <span className="text-[#F8FAFC]">{cit.title}</span>
                        <span className="text-[#14B8A6] font-mono">
                          score {(cit.score * 100).toFixed(0)}%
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
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#22C55E] text-[#080D19] font-semibold text-sm hover:bg-[#16A34A] disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    APPROVE ACTION
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleReject}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#EF4444] font-semibold text-sm hover:bg-[#EF4444]/25 disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    REJECT ACTION
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/30 text-xs text-[#22C55E]">
                  Recommendation status: <strong className="uppercase">{latestRec.status}</strong>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-[#94A3B8]">No recommendation generated yet.</p>
          )}
        </div>
      </div>

      {/* Recovery & Postmortem */}
      {(incident.recovery_actions.length > 0 || incident.postmortem) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {incident.recovery_actions.length > 0 && (
            <div className="card-surface p-6 space-y-3">
              <h3 className="text-base font-semibold text-[#22C55E]">
                Controlled Recovery &amp; Verification
              </h3>
              {incident.recovery_actions.map((act) => (
                <div key={act.id} className="p-4 rounded-xl bg-[#080D19] border border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <code className="text-[#28D7E5]">{act.tool_name}()</code>
                    <span className="px-2 py-0.5 rounded bg-[#22C55E]/15 text-[#22C55E] uppercase">
                      {act.status}
                    </span>
                  </div>
                  <p className="text-[#94A3B8]">{act.execution_log}</p>
                </div>
              ))}
            </div>
          )}

          {incident.postmortem && (
            <div className="card-surface p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#28D7E5]" />
                  Automated Postmortem
                </h3>
                <Link to="/dashboard/postmortems" className="text-xs text-[#28D7E5] hover:underline">
                  View all
                </Link>
              </div>
              <p className="text-sm font-medium text-[#F8FAFC]">{incident.postmortem.title}</p>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{incident.postmortem.summary}</p>
              <ul className="space-y-1 text-xs text-[#94A3B8]">
                {incident.postmortem.preventive_actions.map((pa, i) => (
                  <li key={i}>• {pa}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Logs + AI Investigation Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 card-surface p-5 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#28D7E5]" />
            Simulated Alerts &amp; Logs
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {incident.alerts.map((a) => (
              <div key={`a-${a.id}`} className="p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs">
                <div className="flex items-center justify-between font-semibold text-[#EF4444]">
                  <span>{a.title}</span>
                  <span>{a.metric_value}</span>
                </div>
              </div>
            ))}
            {incident.logs.map((l) => (
              <div key={l.id} className="p-2.5 rounded-xl bg-[#080D19] border border-slate-800 text-xs font-mono">
                <span className="text-[#F59E0B]">[{l.level}]</span>{' '}
                <span className="text-[#28D7E5]">{l.error_code}</span>{' '}
                <span className="text-[#94A3B8]">{l.message}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 card-surface p-5 flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#28D7E5]" />
              AI Investigation Chat (Evidence-Grounded)
            </h3>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {incident.chat_messages.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">
                  Ask a question about this incident (e.g., &ldquo;Why does the AI believe this is a
                  database connection issue?&rdquo;).
                </p>
              ) : (
                incident.chat_messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-xl text-xs space-y-1 ${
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
          </div>

          <form onSubmit={handleAskChat} className="flex gap-2 pt-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about evidence, logs, or root cause..."
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#080D19] border border-slate-700 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#28D7E5]"
            />
            <button
              type="submit"
              disabled={chatBusy || !question.trim()}
              className="px-4 py-2 rounded-xl bg-[#28D7E5] text-[#080D19] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> Ask
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
