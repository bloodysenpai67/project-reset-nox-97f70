import React from 'react';

interface NoxLogoProps {
  compact?: boolean;
}

export const NoxLogo: React.FC<NoxLogoProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B20D2D]/50 bg-[#0D1220] shadow-[0_0_18px_rgba(178,13,45,0.22)]">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12 2L20.5 6.8V17.2L12 22L3.5 17.2V6.8L12 2Z"
            stroke="#E63950"
            strokeWidth="1.6"
          />
          <path
            d="M8.5 15.5V8.5L15.5 15.5V8.5"
            stroke="#F5F7FA"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="1.4" fill="#E63950" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold tracking-[0.22em] text-[#F5F7FA]">
              PROJECT RESET
            </span>
            <span className="rounded bg-[#B20D2D]/25 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#E63950] border border-[#B20D2D]/40">
              1.0
            </span>
          </div>
          <div className="text-[10px] font-medium tracking-[0.18em] text-[#8B95A7]">
            NOX COMMAND OS
          </div>
        </div>
      )}
    </div>
  );
};
