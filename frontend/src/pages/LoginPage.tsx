import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, User as UserIcon } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('sre@agentops.ai');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('AgentOps2026!');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isRegister) {
        await register(email, fullName, password);
      } else {
        await login(email, password);
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D19] flex flex-col justify-center items-center px-4 py-12 bg-grid-subtle">
      <div className="w-full max-w-md card-surface p-8 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <Link to="/">
            <BrandLogo showTagline />
          </Link>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">
            {isRegister ? 'Create Operator Account' : 'Sign In to AgentOps AI'}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            Access the autonomous incident command dashboard.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#EF4444]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Full Name</label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080D19] border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#28D7E5]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Work Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080D19] border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#28D7E5]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080D19] border border-slate-700 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#28D7E5]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[#28D7E5] text-[#080D19] font-semibold text-sm hover:bg-[#1BC2D0] transition-colors disabled:opacity-60"
          >
            {submitting ? 'Authenticating...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div className="p-3 rounded-xl bg-[#080D19] border border-slate-800 text-xs text-[#94A3B8]">
          Demo SRE credentials prefilled: <code className="text-[#28D7E5]">sre@agentops.ai</code> /{' '}
          <code className="text-[#28D7E5]">AgentOps2026!</code>
        </div>

        <div className="flex items-center justify-between text-xs text-[#94A3B8] pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={() => setIsRegister(!isRegister)}
            className="text-[#28D7E5] hover:underline"
          >
            {isRegister ? 'Already have an account? Sign In' : 'Need an account? Register'}
          </button>
          <Link to="/dashboard" className="hover:text-[#F8FAFC]">
            Continue to Dashboard →
          </Link>
        </div>
      </div>
    </div>
  );
};
