import React from 'react';
import { Link } from 'react-router-dom';
import { Github, Mail } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export const PublicFooter: React.FC = () => {
  return (
    <footer id="documentation" className="border-t border-slate-800/80 bg-[#080D19]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-4">
            <BrandLogo showTagline />
            <p className="text-sm text-[#94A3B8] max-w-md leading-relaxed">
              From Incident Chaos to Intelligent Resolution. AgentOps AI helps engineering teams
              detect incidents, investigate root causes, retrieve operational runbooks, and execute
              human-approved recovery safely.
            </p>
            <div className="flex items-center gap-4 pt-2">
              <a
                href="https://github.com/Rethinavel-SK/ISAI-HACKATHON"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-xs font-medium text-[#94A3B8] hover:text-[#28D7E5] transition-colors"
              >
                <Github className="w-4 h-4" />
                GitHub Repository
              </a>
              <span className="text-slate-700">|</span>
              <a
                href="mailto:ops-team@agentops-ai.example"
                className="inline-flex items-center gap-2 text-xs font-medium text-[#94A3B8] hover:text-[#28D7E5] transition-colors"
              >
                <Mail className="w-4 h-4" />
                ops-team@agentops-ai.example
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#F8FAFC] mb-4">Platform</h4>
            <ul className="space-y-2.5 text-sm text-[#94A3B8]">
              <li><Link to="/platform" className="hover:text-[#F8FAFC]">Platform Overview</Link></li>
              <li><Link to="/agents" className="hover:text-[#F8FAFC]">AI Agents</Link></li>
              <li><Link to="/architecture" className="hover:text-[#F8FAFC]">System Architecture</Link></li>
              <li><Link to="/dashboard" className="hover:text-[#F8FAFC]">Operations Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#F8FAFC] mb-4">Documentation</h4>
            <ul className="space-y-2.5 text-sm text-[#94A3B8]">
              <li><Link to="/dashboard/runbooks" className="hover:text-[#F8FAFC]">RAG Runbook Library</Link></li>
              <li><Link to="/dashboard/evaluation" className="hover:text-[#F8FAFC]">Evaluation Suite</Link></li>
              <li><Link to="/dashboard/postmortems" className="hover:text-[#F8FAFC]">Postmortem Reports</Link></li>
              <li><Link to="/login" className="hover:text-[#F8FAFC]">Operator Sign In</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <p>© {new Date().getFullYear()} AgentOps AI. Open-source Autonomous IT Operations MVP.</p>
          <p>Safety-first: Human-in-the-Loop Approval &amp; Allowlisted Simulated Tools</p>
        </div>
      </div>
    </footer>
  );
};
