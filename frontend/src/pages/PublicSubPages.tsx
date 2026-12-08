import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Bot, Cpu, FileText, Layers, Search, ShieldCheck, Wrench } from 'lucide-react';
import { PublicNavbar } from '../components/PublicNavbar';
import { PublicFooter } from '../components/PublicFooter';

export const PlatformPage: React.FC = () => (
  <div className="min-h-screen bg-[#080D19] text-[#F8FAFC]">
    <PublicNavbar />
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
      <div className="max-w-3xl space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#28D7E5]">Platform Overview</p>
        <h1 className="text-4xl font-bold tracking-tight">Autonomous IT Operations, Built for Reliability</h1>
        <p className="text-[#94A3B8] leading-relaxed">
          AgentOps AI unifies incident simulation, telemetry ingestion, LangGraph multi-agent reasoning,
          ChromaDB runbook retrieval, and human-approved recovery into a single operations platform.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { title: 'Multi-Agent Investigation', desc: 'Five specialized agents collaborate over shared state to triage, analyze logs, diagnose root cause, and propose safe fixes.', icon: Bot },
          { title: 'ChromaDB RAG Knowledge Base', desc: 'Semantic retrieval over operational runbooks ensures every remediation cites verified engineering procedures.', icon: Layers },
          { title: 'Human-Approved Execution', desc: 'No action runs without explicit operator approval, risk review, and post-recovery health verification.', icon: ShieldCheck },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="card-surface p-6 space-y-3">
              <Icon className="w-6 h-6 text-[#28D7E5]" />
              <h3 className="text-lg font-semibold">{card.title}</h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed">{card.desc}</p>
            </div>
          );
        })}
      </div>

      <Link
        to="/dashboard"
        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#28D7E5] text-[#080D19] font-semibold text-sm"
      >
        Open Operations Dashboard <ArrowRight className="w-4 h-4" />
      </Link>
    </main>
    <PublicFooter />
  </div>
);

export const ArchitecturePage: React.FC = () => (
  <div className="min-h-screen bg-[#080D19] text-[#F8FAFC]">
    <PublicNavbar />
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#14B8A6]">System Architecture</p>
        <h1 className="text-4xl font-bold tracking-tight">End-to-End Orchestration &amp; Safety</h1>
        <p className="text-[#94A3B8]">
          Every stage from telemetry ingestion to postmortem generation is persisted in SQLite/SQLAlchemy
          and orchestrated via a stateful LangGraph workflow.
        </p>
      </div>

      <div className="space-y-4">
        {[
          ['1. Monitoring & Simulation Layer', 'Generates or ingests alerts, service health metrics, and structured logs.'],
          ['2. LangGraph Orchestrator', 'Maintains shared state across Monitoring, Log Analysis, RCA, and Resolution nodes.'],
          ['3. LLM Provider Abstraction', 'Supports Gemini API, OpenAI API, and deterministic Demo Mode when no API key is configured.'],
          ['4. ChromaDB RAG Engine', 'Chunks and embeds Markdown runbooks for semantic citation during remediation planning.'],
          ['5. Human-in-the-Loop Gate', 'Pauses workflow until operator approves or rejects the recommended allowlisted tool.'],
          ['6. Verification & Reporting', 'Verifies SLA restoration and invokes the Reporting Agent to build the postmortem.'],
        ].map(([title, desc]) => (
          <div key={title} className="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="font-semibold text-[#F8FAFC]">{title}</h3>
            <p className="text-sm text-[#94A3B8] sm:max-w-md sm:text-right">{desc}</p>
          </div>
        ))}
      </div>
    </main>
    <PublicFooter />
  </div>
);

export const PublicAgentsPage: React.FC = () => (
  <div className="min-h-screen bg-[#080D19] text-[#F8FAFC]">
    <PublicNavbar />
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
      <div className="space-y-3 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#28D7E5]">AI Agents</p>
        <h1 className="text-4xl font-bold tracking-tight">Specialized Autonomous Agents</h1>
        <p className="text-[#94A3B8]">
          Each agent has a focused responsibility, structured JSON output, and strict tool allowlist.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[
          { name: 'Monitoring Agent', desc: 'Evaluates service health, metrics, and alert thresholds.', icon: Activity },
          { name: 'Log Analysis Agent', desc: 'Groups error patterns, extracts timestamps, and isolates anomalies.', icon: Search },
          { name: 'Root Cause Analysis Agent', desc: 'Correlates multi-signal evidence and historical incidents.', icon: Cpu },
          { name: 'Resolution Agent', desc: 'Retrieves ChromaDB runbooks and recommends safe allowlisted tools.', icon: Wrench },
          { name: 'Reporting Agent', desc: 'Produces chronological timelines and structured postmortems.', icon: FileText },
        ].map((ag) => {
          const Icon = ag.icon;
          return (
            <div key={ag.name} className="card-surface p-6 space-y-3">
              <Icon className="w-6 h-6 text-[#28D7E5]" />
              <h3 className="text-lg font-semibold">{ag.name}</h3>
              <p className="text-sm text-[#94A3B8]">{ag.desc}</p>
            </div>
          );
        })}
      </div>
    </main>
    <PublicFooter />
  </div>
);
