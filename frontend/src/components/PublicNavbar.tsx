import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export const PublicNavbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Platform', to: '/platform' },
    { label: 'AI Agents', to: '/agents' },
    { label: 'Architecture', to: '/architecture' },
    { label: 'Technology', to: '/#technology' },
    { label: 'Documentation', to: '/#documentation' },
  ];

  const isActive = (to: string) => {
    if (to.startsWith('/#')) return false;
    return location.pathname === to;
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#080D19]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="focus:outline-none">
          <BrandLogo />
        </Link>

        <nav className="hidden lg:flex items-center gap-7">
          {navLinks.map((item) =>
            item.to.startsWith('/#') ? (
              <a
                key={item.label}
                href={item.to}
                className="text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                to={item.to}
                className={`text-sm font-medium transition-colors ${
                  isActive(item.to)
                    ? 'text-[#28D7E5]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <Link
            to="/login"
            className="px-4 py-2 text-sm font-medium text-[#F8FAFC] hover:text-[#28D7E5] transition-colors"
          >
            Sign In
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-[#28D7E5] text-[#080D19] hover:bg-[#1BC2D0] transition-colors"
          >
            Launch Dashboard
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="lg:hidden p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#131F31]"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-[#080D19] px-4 py-4 space-y-3">
          {navLinks.map((item) =>
            item.to.startsWith('/#') ? (
              <a
                key={item.label}
                href={item.to}
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                {item.label}
              </Link>
            )
          )}
          <div className="pt-3 border-t border-slate-800 flex flex-col gap-2">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center py-2.5 rounded-xl border border-slate-700 text-sm font-medium text-[#F8FAFC]"
            >
              Sign In
            </Link>
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center py-2.5 rounded-xl bg-[#28D7E5] text-[#080D19] text-sm font-semibold"
            >
              Launch Dashboard
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
