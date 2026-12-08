import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Play, ShieldAlert } from 'lucide-react';
import { api } from '../services/api';
import type { IncidentSummary } from '../types';

export const IncidentsPage: React.FC = () => {
  const [incidents, setIncidents] = useState<IncidentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const navigate = useNavigate();

  const load = () => {
    api
      .getIncidents()
      .then(setIncidents)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSimulate = async (
    scenario: 'db_pool_exhaustion' | 'api_latency' | 'service_unavailable'
  ) => {
    setSimulating(true);
    try {
      const created = await api.simulateIncident(scenario, true);
      navigate(`/dashboard/incidents/${created.id}`);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Incidents</h1>
          <p className="text-sm text-[#94A3B8]">
            Manage active and resolved incidents, or trigger a simulated failure scenario.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={simulating}
            onClick={() => handleSimulate('db_pool_exhaustion')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#28D7E5] text-[#080D19] text-xs font-semibold hover:bg-[#1BC2D0] disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" /> DB Pool Exhaustion
          </button>
          <button
            type="button"
            disabled={simulating}
            onClick={() => handleSimulate('api_latency')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#131F31] border border-slate-700 text-xs font-semibold hover:border-[#28D7E5]/50 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 text-[#F59E0B]" /> API Latency
          </button>
          <button
            type="button"
            disabled={simulating}
            onClick={() => handleSimulate('service_unavailable')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#131F31] border border-slate-700 text-xs font-semibold hover:border-[#EF4444]/50 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 text-[#EF4444]" /> Service Unavailable
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-[#94A3B8]">Loading incidents...</p>
      ) : incidents.length === 0 ? (
        <div className="card-surface p-10 text-center space-y-3">
          <ShieldAlert className="w-8 h-8 text-[#28D7E5] mx-auto" />
          <h3 className="text-base font-semibold">No incidents in database</h3>
          <p className="text-sm text-[#94A3B8]">
            Click one of the simulation scenarios above to generate alerts, logs, and run the multi-agent RCA pipeline.
          </p>
        </div>
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#080D19] border-b border-slate-800 text-xs uppercase text-[#94A3B8]">
                <tr>
                  <th className="px-5 py-3.5">Key</th>
                  <th className="px-5 py-3.5">Title</th>
                  <th className="px-5 py-3.5">Service</th>
                  <th className="px-5 py-3.5">Severity</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Confidence</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {incidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-[#16243A]/50">
                    <td className="px-5 py-4 font-mono text-xs text-[#28D7E5]">
                      {inc.incident_key}
                    </td>
                    <td className="px-5 py-4 font-medium text-[#F8FAFC] max-w-xs truncate">
                      {inc.title}
                    </td>
                    <td className="px-5 py-4 text-xs text-[#94A3B8]">
                      {inc.service_name || `Service #${inc.service_id}`}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full capitalize ${
                          inc.severity === 'critical'
                            ? 'bg-[#EF4444]/15 text-[#EF4444]'
                            : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                        }`}
                      >
                        {inc.severity}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full ${
                          inc.status === 'resolved'
                            ? 'bg-[#22C55E]/15 text-[#22C55E]'
                            : 'bg-[#28D7E5]/15 text-[#28D7E5]'
                        }`}
                      >
                        {inc.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-[#94A3B8]">
                      {inc.confidence_score ? `${Math.round(inc.confidence_score * 100)}%` : '—'}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        to={`/dashboard/incidents/${inc.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#28D7E5] hover:underline"
                      >
                        Inspect <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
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
