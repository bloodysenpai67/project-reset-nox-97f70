import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  ShieldAlert,
  CheckSquare,
  CalendarClock,
  NotebookPen,
  BarChart3,
  Settings,
  Bot,
  Menu,
  X,
  User,
  Timer,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { NavRoute } from '../../types';
import { NoxLogo } from '../ui/NoxLogo';
import { NoxDrawer } from './NoxDrawer';
import { generateNoxReport } from '../../utils/noxEngine';
import { formatTimerSeconds } from '../../utils/date';

interface NavItem {
  id: NavRoute;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'nox', label: 'NOX AI', shortLabel: 'NOX AI', icon: <Bot className="h-4 w-4" /> },
  { id: 'study', label: 'Study', shortLabel: 'Study', icon: <BookOpen className="h-4 w-4" /> },
  { id: 'reset15', label: 'RESET-15', shortLabel: 'RESET-15', icon: <ShieldAlert className="h-4 w-4" /> },
  { id: 'habits', label: 'Habits', shortLabel: 'Habits', icon: <CheckSquare className="h-4 w-4" /> },
  { id: 'routine', label: 'Routine', shortLabel: 'Routine', icon: <CalendarClock className="h-4 w-4" /> },
  { id: 'journal', label: 'Journal', shortLabel: 'Journal', icon: <NotebookPen className="h-4 w-4" /> },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: <Settings className="h-4 w-4" /> },
];

const MOBILE_PRIMARY_IDS: NavRoute[] = ['dashboard', 'nox', 'study', 'habits'];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    data,
    activeRoute,
    setActiveRoute,
    setNoxOpen,
    toastMessage,
    studyTimer,
    reset15Timer,
  } = useApp();

  const [now, setNow] = useState<Date>(() => new Date());
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const report = generateNoxReport(data, now);
  const dateLabel = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timeLabel = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const mobilePrimary = NAV_ITEMS.filter((i) => MOBILE_PRIMARY_IDS.includes(i.id));
  const mobileSecondary = NAV_ITEMS.filter((i) => !MOBILE_PRIMARY_IDS.includes(i.id));
  const isSecondaryActive = mobileSecondary.some((i) => i.id === activeRoute);

  return (
    <div className="nox-ambient-bg min-h-screen flex flex-col lg:flex-row text-[#F5F7FA]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#8B95A7]/15 bg-[#070A12]/95 backdrop-blur-md z-30">
        <div className="flex h-16 items-center px-5 border-b border-[#8B95A7]/15">
          <NoxLogo />
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveRoute(item.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-[#B20D2D]/20 text-[#F5F7FA] border border-[#B20D2D]/50 shadow-[0_0_16px_rgba(178,13,45,0.18)]'
                    : 'text-[#8B95A7] hover:bg-[#111827] hover:text-[#F5F7FA] border border-transparent'
                }`}
              >
                <span className={active ? 'text-[#E63950]' : ''}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#8B95A7]/15 p-4">
          <button
            type="button"
            onClick={() => setNoxOpen(true)}
            className="w-full flex items-center justify-between rounded-xl border border-[#8B95A7]/20 bg-[#0D1220] px-3.5 py-2.5 text-left hover:border-[#E63950]/50 transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Bot className="h-4 w-4 shrink-0 text-[#E63950]" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#F5F7FA]">NOX Assistant</div>
                <div className="text-[10px] text-[#8B95A7] truncate">{report.systemStatus}</div>
              </div>
            </div>
            <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top Command Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#8B95A7]/15 bg-[#070A12]/85 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <NoxLogo compact />
            </div>
            <div className="hidden sm:flex items-center gap-3 text-xs">
              <span className="font-semibold tracking-wider text-[#F5F7FA] lg:hidden">
                PROJECT RESET 1.0
              </span>
              <span className="text-[#8B95A7]">{dateLabel}</span>
              <span className="h-3 w-px bg-[#8B95A7]/25" />
              <span className="font-mono font-medium text-[#F5F7FA]">{timeLabel}</span>
            </div>
            <div className="sm:hidden flex flex-col">
              <span className="text-xs font-bold tracking-wider text-[#F5F7FA]">RESET 1.0</span>
              <span className="font-mono text-[11px] text-[#8B95A7]">{timeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live running timer pill */}
            {studyTimer.mode !== 'idle' && (
              <button
                type="button"
                onClick={() => setActiveRoute('study')}
                className="flex items-center gap-1.5 rounded-full border border-[#B20D2D]/50 bg-[#B20D2D]/20 px-2.5 py-1 text-xs font-mono text-[#F5F7FA]"
              >
                <Timer className="h-3.5 w-3.5 text-[#E63950]" />
                <span>{formatTimerSeconds(studyTimer.remainingSeconds)}</span>
              </button>
            )}
            {reset15Timer.mode !== 'idle' && reset15Timer.mode !== 'completed' && (
              <button
                type="button"
                onClick={() => setActiveRoute('reset15')}
                className="flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-mono text-emerald-300"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>{formatTimerSeconds(reset15Timer.remainingSeconds)}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setNoxOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-[#8B95A7]/20 bg-[#0D1220] px-2.5 py-1.5 text-xs font-medium text-[#F5F7FA] hover:border-[#E63950]/50 transition-colors"
              aria-label="Open NOX Assistant"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="hidden md:inline text-[#8B95A7]">NOX:</span>
              <span className="hidden sm:inline">SYSTEM READY</span>
              <Bot className="h-3.5 w-3.5 text-[#E63950]" />
            </button>

            <button
              type="button"
              onClick={() => setActiveRoute('settings')}
              className="flex items-center gap-2 rounded-lg border border-[#8B95A7]/20 bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-[#F5F7FA] hover:border-[#8B95A7]/40 transition-colors"
              aria-label="User Profile and Settings"
            >
              <User className="h-3.5 w-3.5 text-[#E63950]" />
              <span className="hidden sm:inline max-w-[110px] truncate">
                {data.settings.displayName || 'Operator'}
              </span>
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto flex flex-col">
          <div className="flex-1">{children}</div>
          <footer className="mt-10 border-t border-[#8B95A7]/15 pt-5 pb-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] tracking-[0.16em] text-[#8B95A7] uppercase">
            <span>PROJECT RESET 1.0 // NOX SYSTEM READY</span>
            <span>
              CREATED BY <span className="text-[#E63950] font-semibold">BLOODY SENPAI</span>
            </span>
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#8B95A7]/20 bg-[#070A12]/95 backdrop-blur-md"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 h-16">
          {mobilePrimary.map((item) => {
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveRoute(item.id);
                  setMobileMoreOpen(false);
                }}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? 'text-[#E63950]' : 'text-[#8B95A7]'
                }`}
              >
                {item.icon}
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMoreOpen((v) => !v)}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
              isSecondaryActive || mobileMoreOpen ? 'text-[#E63950]' : 'text-[#8B95A7]'
            }`}
            aria-label="More navigation"
          >
            {mobileMoreOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile Secondary Navigation Sheet */}
      {mobileMoreOpen && (
        <div
          className="lg:hidden fixed inset-0 bottom-16 z-20 bg-black/60 backdrop-blur-xs flex items-end"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-2xl border-t border-[#8B95A7]/25 bg-[#0D1220] p-4 grid grid-cols-2 gap-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            {mobileSecondary.map((item) => {
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveRoute(item.id);
                    setMobileMoreOpen(false);
                  }}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium border ${
                    active
                      ? 'bg-[#B20D2D]/20 text-[#F5F7FA] border-[#B20D2D]/50'
                      : 'bg-[#111827] text-[#8B95A7] border-[#8B95A7]/15'
                  }`}
                >
                  <span className={active ? 'text-[#E63950]' : ''}>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-4 z-50 rounded-xl border border-[#B20D2D]/50 bg-[#111827] px-4 py-3 text-xs font-medium text-[#F5F7FA] shadow-2xl"
        >
          {toastMessage}
        </div>
      )}

      <NoxDrawer />
    </div>
  );
};
