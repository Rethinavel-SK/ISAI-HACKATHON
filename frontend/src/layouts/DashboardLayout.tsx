import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Cpu,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Server,
  Settings,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const NAV_GROUPS = [
  {
    title: 'Operations',
    items: [
      { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, exact: true },
      { label: 'Incidents', to: '/dashboard/incidents', icon: AlertCircle },
      { label: 'Services', to: '/dashboard/services', icon: Server },
    ],
  },
  {
    title: 'AI Engine',
    items: [
      { label: 'AI Investigation', to: '/dashboard/investigation', icon: Cpu },
      { label: 'AI Agents', to: '/dashboard/agents', icon: Bot },
      { label: 'Runbooks (RAG)', to: '/dashboard/runbooks', icon: BookOpen },
    ],
  },
  {
    title: 'Governance',
    items: [
      { label: 'Postmortems', to: '/dashboard/postmortems', icon: FileText },
      { label: 'Evaluation', to: '/dashboard/evaluation', icon: BarChart3 },
      { label: 'Settings', to: '/dashboard/settings', icon: Settings },
    ],
  },
];

export const DashboardLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [llmMode, setLlmMode] = useState<string>('demo');

  useEffect(() => {
    api
      .health()
      .then((h) => setLlmMode(h.llm_mode))
      .catch(() => {});
  }, []);

  const isActive = (to: string, exact?: boolean) => {
    if (exact) return location.pathname === to;
    return location.pathname.startsWith(to);
  };

  return (
    <div className="min-h-screen bg-[#080D19] text-[#F8FAFC] flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Persistent Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 shrink-0 bg-[#101827] border-r border-slate-800/80 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-800/80 flex items-center justify-between">
          <Link to="/">
            <BrandLogo size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-[#94A3B8] hover:text-[#F8FAFC]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-6 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1.5">
              <p className="px-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {group.title}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.to, item.exact);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[#28D7E5]/15 text-[#28D7E5] border border-[#28D7E5]/30'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#131F31]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-2.5">
          <div className="px-3 py-2.5 rounded-xl bg-[#080D19] border border-slate-800 flex items-center justify-between">
            <span className="text-xs text-[#94A3B8]">LLM Mode</span>
            <span
              className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded ${
                llmMode === 'demo'
                  ? 'bg-[#F59E0B]/15 text-[#F59E0B]'
                  : 'bg-[#22C55E]/15 text-[#22C55E]'
              }`}
            >
              {llmMode === 'demo' ? 'DEMO MODE' : llmMode}
            </span>
          </div>
          <Link
            to="/"
            className="block text-center text-xs text-[#94A3B8] hover:text-[#28D7E5] py-1"
          >
            ← Back to Public Site
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-[#101827]/90 backdrop-blur border-b border-slate-800/80 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#131F31]"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#94A3B8]">
              <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
              <Activity className="w-4 h-4 text-[#22C55E]" />
              <span className="font-medium text-[#F8FAFC]">Autonomous Ops Engine Active</span>
            </div>
          </div>

          <div className="flex items-center gap-3 relative">
            <button
              type="button"
              onClick={() => setNotifOpen(!notifOpen)}
              className="p-2 rounded-xl bg-[#131F31] border border-slate-800 text-[#94A3B8] hover:text-[#F8FAFC] relative"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="w-2 h-2 rounded-full bg-[#28D7E5] absolute top-1.5 right-1.5" />
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-72 card-surface p-4 shadow-xl z-50 space-y-2">
                <p className="text-xs font-semibold text-[#F8FAFC]">System Notifications</p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  ChromaDB RAG knowledge base synced. Human approval gate enforced for all recovery actions.
                </p>
              </div>
            )}

            <div className="flex items-center gap-2.5 pl-3 border-l border-slate-800">
              <div className="w-8 h-8 rounded-full bg-[#28D7E5]/15 border border-[#28D7E5]/40 flex items-center justify-center text-xs font-bold text-[#28D7E5]">
                {(user?.full_name || 'SRE')[0]}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold text-[#F8FAFC]">
                  {user?.full_name || 'SRE Operator'}
                </p>
                <p className="text-[11px] text-[#94A3B8]">{user?.role || 'Guest Session'}</p>
              </div>
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                  title="Sign out"
                  className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#EF4444]"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              ) : (
                <Link
                  to="/login"
                  className="text-xs font-medium text-[#28D7E5] hover:underline ml-1"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 lg:py-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
