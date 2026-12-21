import React, { useState } from 'react';
import {
  Target,
  BookOpen,
  CheckSquare,
  ShieldAlert,
  Timer,
  TrendingUp,
  Flame,
  Play,
  Pause,
  RotateCcw,
  Edit3,
  Check,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { NoxCard, ProgressBar } from '../components/ui/Card';
import { ParticleEngine } from '../components/ui/ParticleEngine';
import {
  calculateCurrentStreak,
  formatDurationMinutes,
  formatShortDay,
  formatTimerSeconds,
  getLastNDays,
  getLocalDateKey,
} from '../utils/date';
import { getDailyMotivation } from '../utils/noxEngine';

export const Dashboard: React.FC = () => {
  const {
    data,
    updateSettings,
    toggleHabitCompletion,
    setActiveRoute,
    studyTimer,
    setStudyPreset,
    startStudyTimer,
    pauseStudyTimer,
    resumeStudyTimer,
    resetStudyTimer,
  } = useApp();

  const todayKey = getLocalDateKey();
  const dailyMessage = getDailyMotivation(todayKey);

  // Mission editing
  const [editingMission, setEditingMission] = useState(false);
  const [missionDraft, setMissionDraft] = useState(data.settings.dailyMission);

  // Today's metrics
  const todayStudyMinutes = data.studySessions
    .filter((s) => s.date === todayKey)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const targetMinutes = data.settings.dailyStudyTargetMinutes;
  const studyProgressPct = targetMinutes > 0 ? Math.min(100, Math.round((todayStudyMinutes / targetMinutes) * 100)) : 0;

  const totalHabits = data.habits.length;
  const completedHabitIds = data.habitCompletions[todayKey] || [];
  const completedHabitsCount = data.habits.filter((h) => completedHabitIds.includes(h.id)).length;
  const habitPct = totalHabits > 0 ? Math.round((completedHabitsCount / totalHabits) * 100) : 0;

  const totalRoutine = data.routineItems.length;
  const completedRoutineIds = data.routineCompletions[todayKey] || [];
  const completedRoutineCount = data.routineItems.filter((r) => completedRoutineIds.includes(r.id)).length;
  const routinePct = totalRoutine > 0 ? Math.round((completedRoutineCount / totalRoutine) * 100) : 100;

  const dailyCompletionPct = Math.round((studyProgressPct + habitPct + routinePct) / 3);
  const currentStreak = calculateCurrentStreak(data.habitCompletions, totalHabits, todayKey);

  // Weekly chart data (real stored data only)
  const last7Days = getLastNDays(7, todayKey);
  const weeklyData = last7Days.map((dayKey) => {
    const mins = data.studySessions
      .filter((s) => s.date === dayKey)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    const habCount = (data.habitCompletions[dayKey] || []).length;
    const habPct = totalHabits > 0 ? Math.round((habCount / totalHabits) * 100) : 0;
    return {
      day: formatShortDay(dayKey),
      studyHours: Number((mins / 60).toFixed(2)),
      habitPct: habPct,
    };
  });

  const saveMission = () => {
    const trimmed = missionDraft.trim();
    if (trimmed) {
      updateSettings({ dailyMission: trimmed });
    }
    setEditingMission(false);
  };

  return (
    <div className="space-y-6 nox-dashboard-emerge">
      {/* Interactive Particle Hero Command Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#B20D2D]/35 bg-[#070A12] min-h-[168px] flex flex-col justify-between p-5 sm:p-6">
        <ParticleEngine
          mode={studyTimer.mode === 'running' ? 'focus' : 'dashboard'}
          interactive={true}
          className="absolute inset-0 z-0 opacity-90"
        />
        <div className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-r from-[#070A12]/90 via-[#070A12]/55 to-[#070A12]/80" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 max-w-2xl">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#B20D2D]/25 text-[#E63950] border border-[#B20D2D]/50 backdrop-blur-xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E63950]">
                <span>Daily Directive</span>
                <span className="text-[#AA88FF]">•</span>
                <span className="text-[#8B95A7]">
                  {studyTimer.mode === 'running' ? 'Focus Mode Active' : 'Interactive Core'}
                </span>
              </div>
              <p className="mt-1.5 text-sm sm:text-base font-medium text-[#F5F7FA] drop-shadow-xs">
                "{dailyMessage}"
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveRoute('reset15')}
            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl border border-[#8B95A7]/30 bg-[#0D1220]/90 backdrop-blur-xs px-4 py-2.5 text-xs font-medium text-[#F5F7FA] hover:border-[#E63950]/60 transition-colors"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-[#E63950]" />
            <span>Need a Pause? RESET-15</span>
          </button>
        </div>
      </div>

      {/* Daily Overview Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="nox-panel rounded-xl p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#8B95A7]">
            Daily Completion
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#F5F7FA]">{dailyCompletionPct}%</div>
          <div className="mt-2.5">
            <ProgressBar value={dailyCompletionPct} heightClass="h-1.5" />
          </div>
        </div>

        <div className="nox-panel rounded-xl p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#8B95A7]">
            Study Completed
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#F5F7FA]">
            {formatDurationMinutes(todayStudyMinutes)}
          </div>
          <div className="mt-1 text-xs text-[#8B95A7]">
            Target: {formatDurationMinutes(targetMinutes)}
          </div>
        </div>

        <div className="nox-panel rounded-xl p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#8B95A7]">
            Habits Completed
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#F5F7FA]">
            {completedHabitsCount}
            <span className="text-sm font-normal text-[#8B95A7]"> / {totalHabits}</span>
          </div>
          <div className="mt-1 text-xs text-[#8B95A7]">{habitPct}% complete</div>
        </div>

        <div className="nox-panel rounded-xl p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#8B95A7]">
            Current Streak
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#F5F7FA]">
            <Flame className="h-5 w-5 text-[#E63950]" />
            <span>{currentStreak}d</span>
          </div>
          <div className="mt-1 text-xs text-[#8B95A7]">Consistent days</div>
        </div>

        <div className="nox-panel rounded-xl p-4 col-span-2 lg:col-span-1">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#8B95A7]">
            Daily Goal Progress
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#F5F7FA]">{studyProgressPct}%</div>
          <div className="mt-2.5">
            <ProgressBar value={studyProgressPct} heightClass="h-1.5" />
          </div>
        </div>
      </div>

      {/* 6 Core Dashboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {/* 1. Daily Mission */}
        <NoxCard
          title="Daily Mission"
          subtitle="Primary objective for today"
          icon={<Target className="h-4 w-4" />}
          className="nox-stagger-card"
          action={
            !editingMission ? (
              <button
                type="button"
                onClick={() => {
                  setMissionDraft(data.settings.dailyMission);
                  setEditingMission(true);
                }}
                aria-label="Edit daily mission"
                className="rounded-lg p-1.5 text-[#8B95A7] hover:bg-[#0D1220] hover:text-[#F5F7FA]"
              >
                <Edit3 className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={saveMission}
                aria-label="Save daily mission"
                className="rounded-lg p-1.5 text-emerald-400 hover:bg-[#0D1220]"
              >
                <Check className="h-4 w-4" />
              </button>
            )
          }
        >
          {editingMission ? (
            <div className="space-y-2.5">
              <textarea
                value={missionDraft}
                onChange={(e) => setMissionDraft(e.target.value)}
                rows={3}
                maxLength={220}
                className="w-full rounded-lg border border-[#8B95A7]/25 bg-[#0D1220] px-3 py-2 text-sm text-[#F5F7FA] focus:border-[#E63950] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingMission(false)}
                  className="rounded-lg px-3 py-1.5 text-xs text-[#8B95A7] hover:text-[#F5F7FA]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveMission}
                  className="rounded-lg bg-[#B20D2D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#E63950]"
                >
                  Save Mission
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-[#F5F7FA]">
                {data.settings.dailyMission}
              </p>
              <div className="flex items-center justify-between rounded-lg bg-[#0D1220] px-3 py-2 text-xs text-[#8B95A7] border border-[#8B95A7]/10">
                <span>Routine progress</span>
                <span className="font-semibold text-[#F5F7FA]">
                  {completedRoutineCount} / {totalRoutine} blocks
                </span>
              </div>
            </div>
          )}
        </NoxCard>

        {/* 2. Study Tracker */}
        <NoxCard
          title="Study Tracker"
          subtitle="Today's deep work output"
          icon={<BookOpen className="h-4 w-4" />}
          action={
            <button
              type="button"
              onClick={() => setActiveRoute('study')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#E63950] hover:underline"
            >
              Open <ArrowRight className="h-3.5 w-3.5" />
            </button>
          }
        >
          <div className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-2xl font-bold text-[#F5F7FA]">
                  {formatDurationMinutes(todayStudyMinutes)}
                </div>
                <div className="text-xs text-[#8B95A7]">
                  of {formatDurationMinutes(targetMinutes)} daily target
                </div>
              </div>
              <div className="text-sm font-semibold text-[#E63950]">{studyProgressPct}%</div>
            </div>
            <ProgressBar value={studyProgressPct} />
            <div className="flex items-center justify-between text-xs text-[#8B95A7]">
              <span>Subjects tracked: {data.subjects.length}</span>
              <span>
                Sessions today: {data.studySessions.filter((s) => s.date === todayKey).length}
              </span>
            </div>
          </div>
        </NoxCard>

        {/* 3. Habit Completion */}
        <NoxCard
          title="Habit Completion"
          subtitle="Tap to check off today's habits"
          icon={<CheckSquare className="h-4 w-4" />}
          action={
            <button
              type="button"
              onClick={() => setActiveRoute('habits')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#E63950] hover:underline"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </button>
          }
        >
          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {data.habits.length === 0 ? (
              <p className="text-xs text-[#8B95A7]">No habits configured yet.</p>
            ) : (
              data.habits.map((habit) => {
                const done = completedHabitIds.includes(habit.id);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => toggleHabitCompletion(habit.id, todayKey)}
                    className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs transition-colors border ${
                      done
                        ? 'border-[#B20D2D]/40 bg-[#B20D2D]/15 text-[#F5F7FA]'
                        : 'border-[#8B95A7]/15 bg-[#0D1220] text-[#8B95A7] hover:text-[#F5F7FA]'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        done
                          ? 'border-[#E63950] bg-[#E63950] text-white'
                          : 'border-[#8B95A7]/40'
                      }`}
                    >
                      {done && <Check className="h-3 w-3" />}
                    </span>
                    <span className={`truncate ${done ? 'line-through opacity-80' : ''}`}>
                      {habit.title}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </NoxCard>

        {/* 4. RESET-15 Shortcut */}
        <NoxCard
          title="RESET-15 Protocol"
          subtitle="Calm urge & distraction reset"
          icon={<ShieldAlert className="h-4 w-4" />}
        >
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-[#8B95A7]">
              Feeling an urge or pull toward distraction? Pause for 15 minutes, breathe, step away from the trigger, and choose your next deliberate action.
            </p>
            <div className="flex items-center justify-between rounded-lg bg-[#0D1220] px-3 py-2 text-xs border border-[#8B95A7]/10">
              <span className="text-[#8B95A7]">Protocols completed</span>
              <span className="font-semibold text-[#F5F7FA]">{data.reset15Sessions.length}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveRoute('reset15')}
              className="w-full rounded-xl bg-[#B20D2D] px-4 py-2.5 text-xs font-semibold tracking-wide text-white hover:bg-[#E63950] transition-colors"
            >
              Launch RESET-15
            </button>
          </div>
        </NoxCard>

        {/* 5. Focus Timer */}
        <NoxCard
          title="Focus Timer"
          subtitle="Active time only (paused time excluded)"
          icon={<Timer className="h-4 w-4" />}
          action={
            <button
              type="button"
              onClick={() => setActiveRoute('study')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#E63950] hover:underline"
            >
              Full View <ArrowRight className="h-3.5 w-3.5" />
            </button>
          }
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="font-mono text-3xl font-bold tracking-tight text-[#F5F7FA]">
                {formatTimerSeconds(studyTimer.remainingSeconds)}
              </div>
              <div className="flex gap-1.5">
                {[25, 50, 90].map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={studyTimer.mode !== 'idle'}
                    onClick={() => setStudyPreset(m)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors ${
                      studyTimer.presetMinutes === m
                        ? 'border-[#E63950] bg-[#B20D2D]/25 text-[#F5F7FA]'
                        : 'border-[#8B95A7]/20 bg-[#0D1220] text-[#8B95A7] disabled:opacity-40'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {studyTimer.mode === 'idle' && (
                <button
                  type="button"
                  onClick={startStudyTimer}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#B20D2D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#E63950]"
                >
                  <Play className="h-3.5 w-3.5" /> Start Focus
                </button>
              )}
              {studyTimer.mode === 'running' && (
                <button
                  type="button"
                  onClick={pauseStudyTimer}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  <Pause className="h-3.5 w-3.5" /> Pause
                </button>
              )}
              {studyTimer.mode === 'paused' && (
                <button
                  type="button"
                  onClick={resumeStudyTimer}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Play className="h-3.5 w-3.5" /> Resume
                </button>
              )}
              <button
                type="button"
                onClick={resetStudyTimer}
                aria-label="Reset focus timer"
                className="rounded-xl border border-[#8B95A7]/25 bg-[#0D1220] p-2 text-[#8B95A7] hover:text-[#F5F7FA]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </NoxCard>

        {/* 6. Weekly Performance */}
        <NoxCard
          title="Weekly Performance"
          subtitle="Study hours (last 7 days)"
          icon={<TrendingUp className="h-4 w-4" />}
          action={
            <button
              type="button"
              onClick={() => setActiveRoute('analytics')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#E63950] hover:underline"
            >
              Analytics <ArrowRight className="h-3.5 w-3.5" />
            </button>
          }
        >
          <div className="h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,149,167,0.12)" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#8B95A7', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#8B95A7', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1220',
                    border: '1px solid rgba(139,149,167,0.25)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F5F7FA',
                  }}
                />
                <Bar dataKey="studyHours" name="Study (hrs)" fill="#E63950" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </NoxCard>
      </div>
    </div>
  );
};
