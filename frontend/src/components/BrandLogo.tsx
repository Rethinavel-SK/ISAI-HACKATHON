import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md';
  showTagline?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', showTagline = false }) => {
  const iconDim = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  return (
    <div className="flex items-center gap-3">
      <div
        className={`${iconDim} rounded-xl bg-[#101827] border border-[#28D7E5]/30 flex items-center justify-center shadow-sm`}
      >
        <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none" aria-hidden="true">
          <circle cx="18" cy="18" r="4" fill="#28D7E5" />
          <circle cx="8" cy="10" r="2.5" fill="#14B8A6" />
          <circle cx="28" cy="10" r="2.5" fill="#14B8A6" />
          <circle cx="8" cy="26" r="2.5" fill="#14B8A6" />
          <circle cx="28" cy="26" r="2.5" fill="#14B8A6" />
          <path
            d="M10.2 11.5L15.2 15.5M25.8 11.5L20.8 15.5M10.2 24.5L15.2 20.5M25.8 24.5L20.8 20.5"
            stroke="#28D7E5"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div>
        <div className="flex items-center gap-1.5">
          <span className="font-bold tracking-tight text-[#F8FAFC] text-lg">AgentOps</span>
          <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-[#28D7E5]/15 text-[#28D7E5] border border-[#28D7E5]/30">
            AI
          </span>
        </div>
        {showTagline && (
          <p className="text-[11px] text-[#94A3B8] leading-none mt-0.5">
            Autonomous IT Operations
          </p>
        )}
      </div>
    </div>
  );
};
