import React from 'react';

interface NoxCardProps {
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const NoxCard: React.FC<NoxCardProps> = ({
  title,
  subtitle,
  icon,
  action,
  children,
  className = '',
}) => {
  return (
    <section
      className={`nox-panel rounded-xl p-4 sm:p-5 transition-colors duration-200 hover:border-[#8B95A7]/30 ${className}`}
    >
      {(title || action) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0D1220] border border-[#8B95A7]/20 text-[#E63950]">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              {title && (
                <h2 className="text-sm font-semibold tracking-wide text-[#F5F7FA] truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-xs text-[#8B95A7] truncate">{subtitle}</p>
              )}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      {children}
    </section>
  );
};

interface ProgressBarProps {
  value: number; // 0-100
  colorClass?: string;
  heightClass?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  colorClass = 'bg-gradient-to-r from-[#B20D2D] to-[#E63950]',
  heightClass = 'h-2',
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={`w-full overflow-hidden rounded-full bg-[#0D1220] border border-[#8B95A7]/15 ${heightClass}`}>
      <div
        className={`h-full rounded-full transition-all duration-500 ease-out ${colorClass}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#8B95A7]/25 bg-[#0D1220]/50 px-6 py-10 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#111827] text-[#8B95A7] border border-[#8B95A7]/20">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-[#F5F7FA]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-[#8B95A7] leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
