import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BellOff,
  Bot,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  FileText,
  GitBranch,
  Layers,
  Lock,
  Search,
  Server,
  ShieldCheck,
  Terminal,
  Wrench,
  Zap,
} from 'lucide-react';
import { PublicNavbar } from '../components/PublicNavbar';
import { PublicFooter } from '../components/PublicFooter';

const AGENTS = [
  {
    id: 'monitoring',
    name: 'Monitoring Agent',
    role: 'Anomaly Detection & Triage',
    summary: 'Detects anomalies and prioritizes incidents.',
    icon: Activity,
    tools: ['get_service_health()', 'get_service_metrics()'],
    details:
      'Continuously evaluates Prometheus-style service metrics, HTTP error rates, latency SLAs, and health probes. Classifies incident severity and initializes the stateful investigation.',
  },
  {
    id: 'log-analysis',
    name: 'Log Analysis Agent',
    role: 'Pattern & Evidence Extraction',
    summary: 'Investigates application logs and extracts relevant evidence.',
    icon: Search,
    tools: ['get_recent_logs()'],
    details:
      'Queries structured application logs, groups recurring error codes (e.g., DB_POOL_EXHAUSTED, HTTP_503), isolates abnormal timestamps, and surfaces factual log evidence.',
  },
  {
    id: 'rca',
    name: 'Root Cause Analysis Agent',
    role: 'Multi-Signal Correlation',
    summary: 'Correlates alerts, logs and metrics to identify probable causes.',
    icon: Cpu,
    tools: ['Incident Memory', 'Evidence Correlator'],
    details:
      'Synthesizes metrics, alerts, log patterns, and similar historical incidents into a ranked root cause with confidence score, supporting evidence, and alternative hypotheses.',
  },
  {
    id: 'resolution',
    name: 'Resolution Agent',
    role: 'RAG Runbook Remediation',
    summary: 'Retrieves remediation procedures and recommends recovery actions.',
    icon: Wrench,
    tools: ['retrieve_runbook()'],
    details:
      'Queries the ChromaDB operational knowledge base for matching runbooks, selects an allowlisted recovery action, explains risk classification, and prepares verification & rollback steps.',
  },
  {
    id: 'reporting',
    name: 'Reporting Agent',
    role: 'Timelines & Postmortems',
    summary: 'Creates incident timelines and postmortem reports.',
    icon: FileText,
    tools: ['verify_service_recovery()'],
    details:
      'Compiles the end-to-end chronological incident timeline, root cause findings, human approval audit, recovery verification results, and preventive engineering recommendations.',
  },
];

const WORKFLOW_STEPS = [
  { step: 'DETECT', desc: 'Capture alerts & metric anomalies' },
  { step: 'INVESTIGATE', desc: 'Inspect health, metrics & logs' },
  { step: 'DIAGNOSE', desc: 'Correlate evidence for RCA' },
  { step: 'APPROVE', desc: 'Human-in-the-loop gate' },
  { step: 'RESOLVE', desc: 'Execute allowlisted tool' },
  { step: 'VERIFY', desc: 'Confirm SLA restoration' },
  { step: 'LEARN', desc: 'Postmortem & incident memory' },
];

const ARCH_LAYERS = [
  { label: 'Monitoring Inputs', sub: 'Service Health, Latency, HTTP 5xx, Pool Metrics' },
  { label: 'Data Collection Layer', sub: 'Alerts, Structured Logs & Telemetry Persistence' },
  { label: 'Central AI Orchestrator (LangGraph)', sub: 'Stateful Graph, Conditional Transitions & Retries' },
  { label: 'Specialized AI Agents', sub: 'Monitoring, Log Analysis, RCA, Resolution, Reporting' },
  { label: 'RAG Knowledge Base', sub: 'ChromaDB Vector Store & Markdown Runbooks' },
  { label: 'Human Approval', sub: 'Explicit Operator Sign-Off & Risk Review' },
  { label: 'Controlled Recovery Tools', sub: 'Allowlisted Simulated Remediation Functions' },
  { label: 'Verification and Reporting', sub: 'Health Verification & Automated Postmortem' },
];

const TECH_STACK = [
  { name: 'Python', cat: 'Backend Runtime' },
  { name: 'FastAPI', cat: 'REST API & OpenAPI' },
  { name: 'React', cat: 'Frontend UI' },
  { name: 'TypeScript', cat: 'Type Safety' },
  { name: 'LangGraph', cat: 'Multi-Agent Orchestration' },
  { name: 'Gemini / GPT', cat: 'LLM Reasoning' },
  { name: 'ChromaDB', cat: 'Vector RAG Store' },
  { name: 'PostgreSQL / SQLite', cat: 'Relational Persistence' },
  { name: 'Docker', cat: 'Containerization' },
  { name: 'Prometheus', cat: 'Metrics Model' },
  { name: 'Grafana', cat: 'Observability Inspiration' },
];

export const LandingPage: React.FC = () => {
  const [selectedAgentId, setSelectedAgentId] = useState<string>('rca');
  const selectedAgent = AGENTS.find((a) => a.id === selectedAgentId) || AGENTS[0];

  return (
    <div className="min-h-screen bg-[#080D19] text-[#F8FAFC]">
      <PublicNavbar />

      {/* SECTION 2: HERO */}
      <section className="relative overflow-hidden bg-grid-subtle border-b border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#131F31] border border-[#28D7E5]/30 text-xs font-medium text-[#28D7E5]">
              <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
              From Incident Chaos to Intelligent Resolution
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              IT Operations, Reimagined with{' '}
              <span className="text-[#28D7E5]">Autonomous AI.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed max-w-2xl mx-auto">
              Detect incidents, investigate root causes and resolve operational issues with
              intelligent AI agents working alongside your engineering team.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <Link
                to="/dashboard"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#28D7E5] text-[#080D19] font-semibold text-sm hover:bg-[#1BC2D0] transition-colors"
              >
                Explore the Platform
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#how-it-works"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#131F31] border border-slate-700 text-[#F8FAFC] font-medium text-sm hover:border-[#28D7E5]/50 transition-colors"
              >
                See How It Works
              </a>
            </div>
          </div>

          {/* Interactive Hero Product Preview */}
          <div className="mt-16 card-surface p-5 sm:p-7 shadow-2xl border-slate-800/90 bg-[#101827]/95">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                <span className="text-sm font-semibold text-[#F8FAFC]">
                  System Health: Operational
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#131F31] border border-slate-700 text-[#94A3B8]">
                  LangGraph Multi-Agent Pipeline
                </span>
              </div>
              <Link
                to="/dashboard"
                className="text-xs font-medium text-[#28D7E5] hover:underline inline-flex items-center gap-1"
              >
                Open Live Console <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-5">
              {/* Left metrics column */}
              <div className="lg:col-span-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 rounded-xl bg-[#131F31] border border-slate-800">
                    <p className="text-xs text-[#94A3B8]">Active Incidents</p>
                    <p className="text-2xl font-bold text-[#F8FAFC] mt-1">1</p>
                    <p className="text-[11px] text-[#F59E0B] mt-1">Awaiting Approval</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#131F31] border border-slate-800">
                    <p className="text-xs text-[#94A3B8]">Service Availability</p>
                    <p className="text-2xl font-bold text-[#22C55E] mt-1">99.96%</p>
                    <p className="text-[11px] text-[#94A3B8] mt-1">4 Core Services</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#131F31] border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F8FAFC]">AI Investigation Status</span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-[#28D7E5]/15 text-[#28D7E5]">
                      Evidence Verified
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    Root Cause: DB connection pool saturation (98.5% utilization) correlated with
                    HTTP 500 timeout logs on <code className="text-[#28D7E5]">orders-api</code>.
                  </p>
                </div>
              </div>

              {/* Center animated agent connection graph */}
              <div className="lg:col-span-5 p-4 rounded-xl bg-[#080D19] border border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-[#F8FAFC]">Agent Activity Mesh</span>
                  <span className="text-[11px] text-[#14B8A6]">ChromaDB RAG Connected</span>
                </div>

                <div className="grid grid-cols-5 gap-2 items-center py-4">
                  {AGENTS.map((ag, idx) => {
                    const Icon = ag.icon;
                    return (
                      <div key={ag.id} className="flex flex-col items-center text-center relative">
                        <div className="w-10 h-10 rounded-xl bg-[#131F31] border border-[#28D7E5]/40 flex items-center justify-center text-[#28D7E5] shadow-sm">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] text-[#94A3B8] mt-2 leading-tight">
                          {ag.name.replace(' Agent', '')}
                        </span>
                        {idx < AGENTS.length - 1 && (
                          <div className="hidden sm:block absolute top-5 -right-2 w-4 h-[2px] bg-[#28D7E5]/40 animate-pulse" />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-[#94A3B8]">
                  <span>Gate: Human Approval Required</span>
                  <span className="text-[#22C55E]">Allowlisted Tools Only</span>
                </div>
              </div>

              {/* Right incident timeline */}
              <div className="lg:col-span-3 p-4 rounded-xl bg-[#131F31] border border-slate-800 space-y-3">
                <span className="text-xs font-semibold text-[#F8FAFC]">Incident Timeline</span>
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444] mt-1.5 shrink-0" />
                    <span className="text-[#94A3B8]">Alert: DB pool &gt; 95%</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#28D7E5] mt-1.5 shrink-0" />
                    <span className="text-[#94A3B8]">Logs: 5 timeout errors grouped</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#14B8A6] mt-1.5 shrink-0" />
                    <span className="text-[#94A3B8]">RAG: Runbook #01 cited</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] mt-1.5 shrink-0" />
                    <span className="text-[#94A3B8]">Ready for SRE approval</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: PROBLEM */}
      <section className="py-20 bg-[#101827]/50 border-b border-slate-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#28D7E5] mb-2">
              The Operational Bottleneck
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Modern IT Operations Shouldn&apos;t Depend on Manual Investigation.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                title: 'Alert Overload',
                desc: 'Engineering teams receive alerts from multiple disconnected monitoring systems.',
                icon: BellOff,
              },
              {
                title: 'Fragmented Visibility',
                desc: 'Logs, metrics and service information are spread across different tools.',
                icon: Layers,
              },
              {
                title: 'Slow Root Cause Analysis',
                desc: 'Engineers manually correlate evidence to identify failures.',
                icon: Clock,
              },
              {
                title: 'Risky Recovery',
                desc: 'Uncontrolled automation can cause additional production issues.',
                icon: AlertTriangle,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card-surface-hover p-6 space-y-4">
                  <div className="w-10 h-10 rounded-xl bg-[#080D19] border border-slate-700 flex items-center justify-center text-[#28D7E5]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-[#F8FAFC]">{item.title}</h3>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: SOLUTION */}
      <section className="py-20 border-b border-slate-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#14B8A6] mb-2">
              The Platform
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Meet Your Autonomous IT Operations Engineer.
            </h2>
            <p className="text-[#94A3B8] mt-3">
              AgentOps AI coordinates specialized LLM agents over a stateful LangGraph workflow to
              turn raw alerts into verified, human-approved resolutions.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { title: 'Intelligent Monitoring', desc: 'Evaluates live service health, error rates, latency, and connection pool saturation.', icon: Activity },
              { title: 'Automated Log Investigation', desc: 'Extracts and groups abnormal log patterns and timestamps across impacted services.', icon: Terminal },
              { title: 'Root Cause Reasoning', desc: 'Correlates multi-signal evidence and historical incident memory without fabricating facts.', icon: Cpu },
              { title: 'RAG-Based Runbook Retrieval', desc: 'Retrieves relevant operational procedures and citations from ChromaDB vector storage.', icon: BookOpen },
              { title: 'Controlled Remediation', desc: 'Executes only allowlisted simulated recovery tools after explicit human sign-off.', icon: ShieldCheck },
              { title: 'Incident Reporting', desc: 'Generates structured timelines, impact assessments, and postmortems automatically.', icon: FileText },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card-surface p-6 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#28D7E5]/10 border border-[#28D7E5]/30 flex items-center justify-center text-[#28D7E5] shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-[#F8FAFC]">{item.title}</h3>
                    <p className="text-sm text-[#94A3B8] mt-1.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: AI AGENTS */}
      <section className="py-20 bg-[#101827]/50 border-b border-slate-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#28D7E5] mb-2">
                Multi-Agent Architecture
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Five Specialized AI Agents
              </h2>
            </div>
            <p className="text-sm text-[#94A3B8]">Click any agent card to inspect its role and tools.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {AGENTS.map((agent) => {
              const Icon = agent.icon;
              const active = agent.id === selectedAgentId;
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => setSelectedAgentId(agent.id)}
                  className={`text-left p-5 rounded-2xl border transition-all ${
                    active
                      ? 'bg-[#131F31] border-[#28D7E5] shadow-lg'
                      : 'bg-[#131F31]/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${
                      active ? 'bg-[#28D7E5] text-[#080D19]' : 'bg-[#080D19] text-[#28D7E5]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-sm text-[#F8FAFC]">{agent.name}</h3>
                  <p className="text-xs text-[#94A3B8] mt-1.5 leading-relaxed">{agent.summary}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-6 card-surface p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2.5">
                <Bot className="w-5 h-5 text-[#28D7E5]" />
                <h3 className="text-xl font-bold text-[#F8FAFC]">{selectedAgent.name}</h3>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#14B8A6]/15 text-[#14B8A6] border border-[#14B8A6]/30">
                  {selectedAgent.role}
                </span>
              </div>
              <p className="text-sm text-[#94A3B8] leading-relaxed">{selectedAgent.details}</p>
            </div>
            <div className="shrink-0">
              <p className="text-xs uppercase tracking-wider text-[#94A3B8] mb-2">
                Allowlisted Tools
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedAgent.tools.map((tool) => (
                  <code
                    key={tool}
                    className="text-xs px-3 py-1.5 rounded-lg bg-[#080D19] border border-slate-800 text-[#28D7E5]"
                  >
                    {tool}
                  </code>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: HOW IT WORKS */}
      <section id="how-it-works" className="py-20 border-b border-slate-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#28D7E5] mb-2">
              Closed-Loop Operations
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">How AgentOps AI Works</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {WORKFLOW_STEPS.map((item, idx) => (
              <div key={item.step} className="relative card-surface p-4 text-center space-y-2">
                <div className="text-[11px] font-mono text-[#28D7E5]">0{idx + 1}</div>
                <div className="text-xs font-bold tracking-wider text-[#F8FAFC]">{item.step}</div>
                <p className="text-[11px] text-[#94A3B8] leading-snug">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: ARCHITECTURE */}
      <section className="py-20 bg-[#101827]/50 border-b border-slate-800/60">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#14B8A6] mb-2">
              System Blueprint
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Layered Autonomous Architecture
            </h2>
          </div>

          <div className="space-y-3">
            {ARCH_LAYERS.map((layer, idx) => (
              <div key={layer.label} className="flex flex-col items-center">
                <div className="w-full card-surface px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-[#080D19] border border-[#28D7E5]/30 text-[#28D7E5] text-xs font-mono flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="font-semibold text-sm sm:text-base text-[#F8FAFC]">
                      {layer.label}
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm text-[#94A3B8]">{layer.sub}</span>
                </div>
                {idx < ARCH_LAYERS.length - 1 && (
                  <div className="w-[2px] h-4 bg-[#28D7E5]/40" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 8: TECHNOLOGY STACK */}
      <section id="technology" className="py-20 border-b border-slate-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#28D7E5] mb-2">
              Engineering Foundation
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Technology Stack</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {TECH_STACK.map((tech) => (
              <div key={tech.name} className="card-surface-hover p-4 text-center space-y-1">
                <p className="text-sm font-semibold text-[#F8FAFC]">{tech.name}</p>
                <p className="text-[11px] text-[#94A3B8]">{tech.cat}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 9: SAFETY AND TRUST */}
      <section className="py-20 bg-[#101827]/50 border-b border-slate-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#22C55E] mb-2">
              Guardrails by Design
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Safety, Governance &amp; Human Trust
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { title: 'Human-in-the-Loop Approval', desc: 'Every remediation action pauses at an explicit operator approval gate.', icon: ShieldCheck },
              { title: 'Restricted Tool Execution', desc: 'Zero arbitrary shell access. Agents can only invoke predefined Python functions.', icon: Lock },
              { title: 'Evidence-Backed AI Responses', desc: 'Root cause hypotheses cite actual logs, metrics, and retrieved runbooks.', icon: CheckCircle2 },
              { title: 'Complete Audit Trails', desc: 'Every agent step, approval decision, and recovery action is persisted in SQL.', icon: Database },
              { title: 'Action Allowlists', desc: 'Only safe, reversible simulated remediation tools are exposed to agents.', icon: GitBranch },
              { title: 'Recovery Verification', desc: 'Post-action health verification confirms SLA recovery before closing incidents.', icon: Zap },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card-surface p-6 space-y-3">
                  <Icon className="w-5 h-5 text-[#22C55E]" />
                  <h3 className="text-base font-semibold text-[#F8FAFC]">{item.title}</h3>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 10: CALL TO ACTION */}
      <section className="py-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <Server className="w-10 h-10 text-[#28D7E5] mx-auto" />
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Move from Manual Troubleshooting to Intelligent Operations.
          </h2>
          <p className="text-[#94A3B8] max-w-xl mx-auto">
            Trigger simulated production incidents, watch the LangGraph multi-agent pipeline
            investigate in real time, and approve safe recovery actions.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              to="/dashboard"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#28D7E5] text-[#080D19] font-semibold text-sm hover:bg-[#1BC2D0] transition-colors"
            >
              Launch AgentOps Dashboard
            </Link>
            <Link
              to="/architecture"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#131F31] border border-slate-700 text-[#F8FAFC] font-medium text-sm hover:border-[#28D7E5]/50 transition-colors"
            >
              Explore the Architecture
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
};
