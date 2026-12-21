import React from 'react';
import {
  BarChart3,
  Clock,
  Flame,
  ShieldAlert,
  BookOpen,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { NoxCard, EmptyState } from '../components/ui/Card';
import {
  calculateCurrentStreak,
  calculateLongestStreak,
  formatDisplayDate,
  formatDurationMinutes,
  formatShortDay,
  getLastNDays,
  getLocalDateKey,
} from '../utils/date';

const PIE_COLORS = ['#E63950', '#3B82F6', '#10B981', '#F59E0B', '#A855F7', '#06B6D4'];

export const Analytics: React.FC = () => {
  const { data } = useApp();
  const todayKey = getLocalDateKey();
  const last7 = getLastNDays(7, todayKey);
  const last14 = getLastNDays(14, todayKey);
  const last30 = getLastNDays(30, todayKey);

  const totalHabits = data.habits.length;
  const currentStreak = calculateCurrentStreak(data.habitCompletions, totalHabits, todayKey);
  const longestStreak = calculateLongestStreak(data.habitCompletions);

  // Study hours
  const weeklyStudyMins = data.studySessions
    .filter((s) => last7.includes(s.date))
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const monthlyStudyMins = data.studySessions
    .filter((s) => last30.includes(s.date))
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  // Today's completion rate
  const todayStudyMins = data.studySessions
    .filter((s) => s.date === todayKey)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const studyPct =
    data.settings.dailyStudyTargetMinutes > 0
      ? Math.min(100, Math.round((todayStudyMins / data.settings.dailyStudyTargetMinutes) * 100))
      : 0;
  const todayHabitCount = (data.habitCompletions[todayKey] || []).length;
  const habitPct = totalHabits > 0 ? Math.round((todayHabitCount / totalHabits) * 100) : 0;
  const todayRoutineCount = (data.routineCompletions[todayKey] || []).length;
  const routinePct =
    data.routineItems.length > 0
      ? Math.round((todayRoutineCount / data.routineItems.length) * 100)
      : 100;
  const dailyCompletionRate = Math.round((studyPct + habitPct + routinePct) / 3);

  // 7-day study bar chart
  const weeklyStudyChart = last7.map((dayKey) => {
    const mins = data.studySessions
      .filter((s) => s.date === dayKey)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    return {
      day: formatShortDay(dayKey),
      hours: Number((mins / 60).toFixed(2)),
    };
  });

  // 14-day habit completion trend
  const hasAnyHabitLogs = Object.values(data.habitCompletions).some((arr) => arr.length > 0);
  const habitTrendChart = last14.map((dayKey) => {
    const count = (data.habitCompletions[dayKey] || []).length;
    const pct = totalHabits > 0 ? Math.round((count / totalHabits) * 100) : 0;
    return {
      date: dayKey.slice(5),
      completion: pct,
    };
  });

  // Subject-wise study distribution
  const subjectTotalsMap: Record<string, { name: string; minutes: number }> = {};
  for (const ses of data.studySessions) {
    const key = ses.subjectName || 'General Study';
    if (!subjectTotalsMap[key]) {
      subjectTotalsMap[key] = { name: key, minutes: 0 };
    }
    subjectTotalsMap[key].minutes += ses.durationMinutes;
  }
  const subjectDistribution = Object.values(subjectTotalsMap).map((item) => ({
    name: item.name,
    hours: Number((item.minutes / 60).toFixed(2)),
    minutes: item.minutes,
  }));

  return (
    <div className="space-y-6">
      {/* Top Real-Time KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="nox-panel rounded-xl p-4">
          <div className="text-xs uppercase tracking-wider text-[#8B95A7]">Daily Completion Rate</div>
          <div className="mt-1.5 text-2xl font-bold text-[#F5F7FA]">{dailyCompletionRate}%</div>
          <div className="mt-1 text-[11px] text-[#8B95A7]">Study + Habits + Routine</div>
        </div>

        <div className="nox-panel rounded-xl p-4">
          <div className="text-xs uppercase tracking-wider text-[#8B95A7]">Weekly Study (7d)</div>
          <div className="mt-1.5 text-2xl font-bold text-[#F5F7FA]">
            {formatDurationMinutes(weeklyStudyMins)}
          </div>
          <div className="mt-1 text-[11px] text-[#8B95A7]">
            Monthly (30d): {formatDurationMinutes(monthlyStudyMins)}
          </div>
        </div>

        <div className="nox-panel rounded-xl p-4">
          <div className="text-xs uppercase tracking-wider text-[#8B95A7]">Habit Streaks</div>
          <div className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#F5F7FA]">
            <Flame className="h-5 w-5 text-[#E63950]" />
            <span>{currentStreak}d</span>
          </div>
          <div className="mt-1 text-[11px] text-[#8B95A7]">Longest: {longestStreak} days</div>
        </div>

        <div className="nox-panel rounded-xl p-4">
          <div className="text-xs uppercase tracking-wider text-[#8B95A7]">RESET-15 Usage</div>
          <div className="mt-1.5 text-2xl font-bold text-[#F5F7FA]">
            {data.reset15Sessions.length}
          </div>
          <div className="mt-1 text-[11px] text-[#8B95A7]">Completed reset protocols</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <NoxCard
          title="Weekly Study Hours"
          subtitle="Calculated from logged focus & manual sessions"
          icon={<BarChart3 className="h-4 w-4" />}
        >
          {data.studySessions.length === 0 ? (
            <EmptyState
              icon={<Clock className="h-5 w-5" />}
              title="No study data yet"
              description="Complete or log a study session to visualize your weekly study hours."
            />
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyStudyChart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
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
                  <Bar dataKey="hours" name="Study (hrs)" fill="#E63950" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </NoxCard>

        <NoxCard
          title="Habit Completion Trend (14 Days)"
          subtitle="Daily percentage of habits completed"
          icon={<TrendingUp className="h-4 w-4" />}
        >
          {!hasAnyHabitLogs ? (
            <EmptyState
              icon={<Flame className="h-5 w-5" />}
              title="No habit records yet"
              description="Check off habits in the Habit Tracker to view your 14-day consistency trend."
            />
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={habitTrendChart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="habitGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#E63950" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#E63950" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,149,167,0.12)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#8B95A7', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#8B95A7', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D1220',
                      border: '1px solid rgba(139,149,167,0.25)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#F5F7FA',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="completion"
                    name="Completion %"
                    stroke="#E63950"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#habitGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </NoxCard>
      </div>

      {/* Subject Distribution + Histories */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <NoxCard
          title="Subject-Wise Distribution"
          subtitle="Hours logged per subject"
          icon={<BookOpen className="h-4 w-4" />}
        >
          {subjectDistribution.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="No subject distribution"
              description="Log study sessions to see your time breakdown by subject."
            />
          ) : (
            <div className="space-y-4">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={subjectDistribution}
                      dataKey="minutes"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={72}
                      paddingAngle={3}
                    >
                      {subjectDistribution.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0D1220',
                        border: '1px solid rgba(139,149,167,0.25)',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#F5F7FA',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5">
                {subjectDistribution.map((s, idx) => (
                  <div key={s.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      <span className="truncate text-[#F5F7FA]">{s.name}</span>
                    </div>
                    <span className="font-mono text-[#8B95A7]">{formatDurationMinutes(s.minutes)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </NoxCard>

        <NoxCard
          title="Focus-Session History"
          subtitle={`${data.studySessions.length} total sessions`}
          icon={<Clock className="h-4 w-4" />}
        >
          {data.studySessions.length === 0 ? (
            <EmptyState
              icon={<Clock className="h-5 w-5" />}
              title="No focus sessions"
              description="Your completed focus sessions will appear here."
            />
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {data.studySessions.slice(0, 12).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-lg bg-[#0D1220] px-3 py-2 text-xs border border-[#8B95A7]/10"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#F5F7FA] truncate">{s.subjectName}</div>
                    <div className="text-[11px] text-[#8B95A7] truncate">
                      {formatDisplayDate(s.date)} • {s.topic}
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-[#E63950] shrink-0 ml-2">
                    {formatDurationMinutes(s.durationMinutes)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </NoxCard>

        <NoxCard
          title="RESET-15 Usage History"
          subtitle={`${data.reset15Sessions.length} total resets`}
          icon={<ShieldAlert className="h-4 w-4" />}
        >
          {data.reset15Sessions.length === 0 ? (
            <EmptyState
              icon={<ShieldAlert className="h-5 w-5" />}
              title="No RESET-15 logs"
              description="Completed urge-reset protocols will be tracked here."
            />
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {data.reset15Sessions.slice(0, 12).map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg bg-[#0D1220] px-3 py-2 text-xs border border-[#8B95A7]/10"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#F5F7FA]">{formatDisplayDate(r.date)}</span>
                    <span className="text-emerald-400 font-mono">
                      {Math.round(r.durationSeconds / 60)}m
                    </span>
                  </div>
                  {r.nextAction && (
                    <div className="mt-0.5 text-[11px] text-[#8B95A7] truncate">
                      Next: {r.nextAction}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </NoxCard>
      </div>
    </div>
  );
};
