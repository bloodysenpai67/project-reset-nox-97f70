import React from 'react';
import { Bot, CheckCircle2, Clock, Sparkles, X, ArrowRight, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { generateNoxReport } from '../../utils/noxEngine';

export const NoxDrawer: React.FC = () => {
  const { data, noxOpen, setNoxOpen, setActiveRoute } = useApp();

  if (!noxOpen) return null;

  const report = generateNoxReport(data);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="NOX Assistant"
      onClick={() => setNoxOpen(false)}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-[#8B95A7]/20 bg-[#0D1220] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#8B95A7]/15 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#B20D2D]/50 bg-[#111827] text-[#E63950]">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-wider text-[#F5F7FA]">NOX ASSISTANT</span>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-400 border border-emerald-500/30">
                  LOCAL
                </span>
              </div>
              <p className="text-[11px] text-[#8B95A7]">Offline rule-based command intelligence</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNoxOpen(false)}
            aria-label="Close NOX Assistant"
            className="rounded-lg p-2 text-[#8B95A7] hover:bg-[#111827] hover:text-[#F5F7FA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <button
            type="button"
            onClick={() => {
              setActiveRoute('nox');
              setNoxOpen(false);
            }}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#B20D2D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#E63950] transition-colors"
          >
            <Bot className="h-4 w-4" /> Open Full NOX AI Chat
          </button>

          <div className="rounded-xl border border-[#B20D2D]/30 bg-[#111827]/90 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#E63950]">
              <ShieldCheck className="h-4 w-4" />
              <span>{report.systemStatus}</span>
            </div>
            <p className="mt-2 text-sm font-medium text-[#F5F7FA]">{report.greeting}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#8B95A7]">{report.dailySummary}</p>
          </div>

          <div className="rounded-xl border border-[#8B95A7]/15 bg-[#111827]/80 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F5F7FA]">
              <Clock className="h-4 w-4 text-[#E63950]" />
              <span>Study Reminder</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#8B95A7]">{report.studyReminder}</p>
            <button
              type="button"
              onClick={() => {
                setActiveRoute('study');
                setNoxOpen(false);
              }}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#E63950] hover:underline"
            >
              Open Study Module <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="rounded-xl border border-[#8B95A7]/15 bg-[#111827]/80 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F5F7FA]">
              <Sparkles className="h-4 w-4 text-[#E63950]" />
              <span>Habit Insight</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#8B95A7]">{report.habitInsight}</p>
          </div>

          <div className="rounded-xl border border-[#8B95A7]/15 bg-[#111827]/80 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F5F7FA]">
              <CheckCircle2 className="h-4 w-4 text-[#E63950]" />
              <span>Recommended Next Actions</span>
            </div>
            <ul className="mt-2.5 space-y-2">
              {report.nextSuggestions.map((s, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 rounded-lg bg-[#0D1220] px-3 py-2 text-xs text-[#F5F7FA] border border-[#8B95A7]/10"
                >
                  <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E63950]" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[#8B95A7]/15 bg-[#111827]/80 p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FA]">
              Daily Review Snapshot
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#8B95A7]">
              {report.dailyReviewSummary}
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
};
