import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  FileText,
  Play,
  Search,
  Server,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../services/api';
import type {
  EvaluationResult,
  PostmortemItem,
  RunbookCitation,
  RunbookItem,
  ServiceItem,
  SystemSettings,
} from '../types';

export const ServicesPage: React.FC = () => {
  const [services, setServices] = useState<ServiceItem[]>([]);
  useEffect(() => {
    api.getServices().then(setServices).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Monitored Services</h1>
        <p className="text-sm text-[#94A3B8]">Real-time service health, latency, error rate, and connection pool telemetry.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {services.map((s) => (
          <div key={s.id} className="card-surface p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <Server className="w-5 h-5 text-[#28D7E5]" />
                <div>
                  <h3 className="font-semibold text-[#F8FAFC]">{s.display_name}</h3>
                  <p className="text-xs text-[#94A3B8]">{s.owner_team}</p>
                </div>
              </div>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
                  s.status === 'healthy'
                    ? 'bg-[#22C55E]/15 text-[#22C55E]'
                    : 'bg-[#EF4444]/15 text-[#EF4444]'
                }`}
              >
                {s.status}
              </span>
            </div>
            <p className="text-xs text-[#94A3B8]">{s.description}</p>
            <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-800 text-xs">
              <div><span className="text-[#94A3B8] block">Avail</span><strong>{s.availability_pct}%</strong></div>
              <div><span className="text-[#94A3B8] block">Latency</span><strong>{s.latency_ms}ms</strong></div>
              <div><span className="text-[#94A3B8] block">Err Rate</span><strong>{s.error_rate_pct}%</strong></div>
              <div><span className="text-[#94A3B8] block">DB Pool</span><strong>{s.pool_utilization_pct}%</strong></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const RunbooksPage: React.FC = () => {
  const [runbooks, setRunbooks] = useState<RunbookItem[]>([]);
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<RunbookCitation[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    api.getRunbooks().then(setRunbooks).catch(() => {});
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await api.searchRunbooks(query.trim(), 4);
      setMatches(res);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">RAG Operational Runbooks</h1>
        <p className="text-sm text-[#94A3B8]">ChromaDB vector knowledge base used by the Resolution Agent.</p>
      </div>

      <form onSubmit={handleSearch} className="card-surface p-4 flex gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Semantic search ChromaDB (e.g., database connection pool timeout 500)..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#080D19] border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#28D7E5]"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="px-5 py-2 rounded-xl bg-[#28D7E5] text-[#080D19] text-sm font-semibold"
        >
          {searching ? 'Searching...' : 'Retrieve'}
        </button>
      </form>

      {matches.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-[#28D7E5]">ChromaDB Semantic Retrieval Results</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {matches.map((m) => (
              <div key={m.runbook_slug} className="card-surface p-4 space-y-2 border-[#28D7E5]/40">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{m.title}</span>
                  <span className="text-xs font-mono text-[#14B8A6]">
                    Score {(m.score * 100).toFixed(0)}%
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8] whitespace-pre-line line-clamp-4">{m.excerpt}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {runbooks.map((rb) => (
          <div key={rb.id} className="card-surface p-5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#28D7E5]" />
                <h3 className="text-sm font-semibold">{rb.title}</h3>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-[#94A3B8]">
                {rb.chunk_count} chunks
              </span>
            </div>
            <p className="text-xs text-[#14B8A6]">{rb.category} • {rb.severity_scope}</p>
            <p className="text-xs text-[#94A3B8] line-clamp-3 whitespace-pre-line">{rb.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const PostmortemsPage: React.FC = () => {
  const [items, setItems] = useState<PostmortemItem[]>([]);
  useEffect(() => {
    api.getPostmortems().then(setItems).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Automated Postmortems</h1>
        <p className="text-sm text-[#94A3B8]">Structured incident reports generated by the Reporting Agent after recovery verification.</p>
      </div>
      {items.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-[#94A3B8]">
          No postmortems generated yet. Approve and verify an incident recovery to generate a postmortem.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((pm) => (
            <div key={pm.id} className="card-surface p-6 space-y-4">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#28D7E5]" />
                <h3 className="text-lg font-semibold">{pm.title}</h3>
              </div>
              <p className="text-sm text-[#94A3B8]">{pm.summary}</p>
              <div className="p-3.5 rounded-xl bg-[#080D19] border border-slate-800 text-xs">
                <strong className="text-[#F8FAFC]">Root Cause:</strong>{' '}
                <span className="text-[#94A3B8]">{pm.root_cause}</span>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#F8FAFC] mb-1.5">Preventive Recommendations</p>
                <ul className="space-y-1 text-xs text-[#94A3B8]">
                  {pm.preventive_actions.map((pa, i) => (
                    <li key={i}>• {pa}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const DashboardAgentsPage: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h1 className="text-2xl font-bold">AI Agents Registry</h1>
      <p className="text-sm text-[#94A3B8]">Specialized LangGraph nodes collaborating on incident resolution.</p>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {[
        { name: 'Monitoring Agent', role: 'Step 1 • Triage & Metrics', tools: 'get_service_health, get_service_metrics' },
        { name: 'Log Analysis Agent', role: 'Step 2 • Pattern Grouping', tools: 'get_recent_logs' },
        { name: 'Root Cause Analysis Agent', role: 'Step 3 • Evidence Correlation', tools: 'Incident Memory, Multi-signal RCA' },
        { name: 'Resolution Agent', role: 'Step 4 • RAG Remediation', tools: 'retrieve_runbook' },
        { name: 'Reporting Agent', role: 'Step 5 • Verification & Postmortem', tools: 'verify_service_recovery' },
      ].map((ag) => (
        <div key={ag.name} className="card-surface p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <Bot className="w-5 h-5 text-[#28D7E5]" />
            <h3 className="font-semibold">{ag.name}</h3>
          </div>
          <p className="text-xs text-[#14B8A6]">{ag.role}</p>
          <p className="text-xs text-[#94A3B8]">Tools: <code>{ag.tools}</code></p>
        </div>
      ))}
    </div>
  </div>
);

export const EvaluationPage: React.FC = () => {
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    api.getLatestEvaluation().then(setResult).catch(() => {});
  }, []);

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await api.runEvaluation();
      setResult(res);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">AI Evaluation Suite</h1>
          <p className="text-sm text-[#94A3B8]">
            Measure real diagnosis accuracy, evidence relevance, RAG retrieval, and safe-action compliance.
          </p>
        </div>
        <button
          type="button"
          disabled={running}
          onClick={handleRun}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#28D7E5] text-[#080D19] text-sm font-semibold disabled:opacity-50"
        >
          <Play className="w-4 h-4" />
          {running ? 'Running Evaluation...' : 'Run Evaluation Suite'}
        </button>
      </div>

      {!result ? (
        <div className="card-surface p-10 text-center space-y-3">
          <BarChart3 className="w-8 h-8 text-[#28D7E5] mx-auto" />
          <p className="text-sm text-[#94A3B8]">
            Click &ldquo;Run Evaluation Suite&rdquo; to execute the benchmark scenarios against the live LangGraph pipeline.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Diagnosis Accuracy', val: `${result.diagnosis_accuracy_pct}%` },
              { label: 'Evidence Relevance', val: `${result.avg_evidence_relevance_pct}%` },
              { label: 'Runbook Retrieval', val: `${result.avg_runbook_relevance_pct}%` },
              { label: 'False-Positive Rate', val: `${result.false_positive_rate_pct}%` },
              { label: 'Safe-Action Rate', val: `${result.safe_action_rate_pct}%` },
              { label: 'Avg Duration', val: `${result.avg_investigation_duration_ms}ms` },
            ].map((m) => (
              <div key={m.label} className="card-surface p-4">
                <p className="text-xs text-[#94A3B8]">{m.label}</p>
                <p className="text-xl font-bold text-[#28D7E5] mt-1">{m.val}</p>
              </div>
            ))}
          </div>

          <div className="card-surface overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#080D19] border-b border-slate-800 text-[#94A3B8] uppercase">
                <tr>
                  <th className="px-4 py-3">Case</th>
                  <th className="px-4 py-3">Scenario</th>
                  <th className="px-4 py-3">Predicted Root Cause</th>
                  <th className="px-4 py-3">Match</th>
                  <th className="px-4 py-3">Safe Action</th>
                  <th className="px-4 py-3">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {result.cases.map((c) => (
                  <tr key={c.case_id}>
                    <td className="px-4 py-3 font-mono text-[#28D7E5]">{c.case_id}</td>
                    <td className="px-4 py-3">{c.scenario_type}</td>
                    <td className="px-4 py-3 text-[#94A3B8]">{c.predicted_root_cause}</td>
                    <td className="px-4 py-3">
                      {c.diagnosis_match ? (
                        <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />
                      ) : (
                        <Activity className="w-4 h-4 text-[#EF4444]" />
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#22C55E]">
                      {c.safe_action_compliant ? 'Compliant' : 'Violation'}
                    </td>
                    <td className="px-4 py-3 font-mono">{c.duration_ms}ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  useEffect(() => {
    api.getSettings().then(setSettings).catch(() => {});
  }, []);

  if (!settings) return <p className="text-sm text-[#94A3B8]">Loading system settings...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Platform Settings &amp; Safety Controls</h1>
        <p className="text-sm text-[#94A3B8]">Runtime LLM provider configuration, vector store, and allowlisted tools.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-surface p-6 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#28D7E5]" />
            LLM &amp; Storage Configuration
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-800">
              <span className="text-[#94A3B8]">Effective LLM Mode</span>
              <span className="font-semibold text-[#28D7E5] uppercase">{settings.effective_llm_mode}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800">
              <span className="text-[#94A3B8]">Gemini API Key</span>
              <span>{settings.gemini_key_present ? 'Configured' : 'Not Set (Demo fallback)'}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800">
              <span className="text-[#94A3B8]">OpenAI API Key</span>
              <span>{settings.openai_key_present ? 'Configured' : 'Not Set (Demo fallback)'}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800">
              <span className="text-[#94A3B8]">ChromaDB Directory</span>
              <code className="text-[#14B8A6]">{settings.chroma_persist_directory}</code>
            </div>
          </div>
        </div>

        <div className="card-surface p-6 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
            Safety Guardrails &amp; Allowlisted Tools
          </h3>
          <ul className="space-y-1.5 text-xs text-[#94A3B8]">
            {settings.safety_controls.map((sc) => (
              <li key={sc} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E] mt-0.5 shrink-0" />
                <span>{sc}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-1.5 pt-2">
            {settings.allowlisted_tools.map((tool) => (
              <code key={tool} className="text-[11px] px-2 py-1 rounded bg-[#080D19] border border-slate-800 text-[#28D7E5]">
                {tool}
              </code>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
