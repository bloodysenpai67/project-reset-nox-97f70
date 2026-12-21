import type { AppData } from '../types';
import {
  calculateCurrentStreak,
  formatDurationMinutes,
  getLocalDateKey,
  getLastNDays,
} from './date';

const DAILY_MESSAGES: string[] = [
  "Your life doesn't change in one day. It changes when you control what you do every day.",
  'Focus on the next 25 minutes. Consistency beats intensity every single week.',
  'Discipline is simply choosing what you want most over what feels easiest right now.',
  'A slow session still counts. Show up, start small, and let momentum do the rest.',
  'Protect your morning hours; they set the tone for your entire day.',
  'Urges and distractions pass when you pause instead of reacting automatically.',
  'Clarity comes from action, not from waiting until you feel ready.',
  'Track the process honestly. Honest data is how you build real self-command.',
  'One missed block does not erase your progress. Reset and execute the next step.',
  'Keep your environment simple, your phone distant, and your next task clear.',
  'Rest is part of discipline. Guard your sleep at 10:30 PM like an appointment.',
  'Small daily wins compound quietly until they become your new standard.',
  'When resistance rises, lower the friction: open the book, set 25 minutes, begin.',
  'Self-respect grows every time you keep a promise you made to yourself.',
];

export function getDailyMotivation(dateKey: string = getLocalDateKey()): string {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return DAILY_MESSAGES[hash % DAILY_MESSAGES.length];
}

export interface NoxReport {
  systemStatus: 'ONLINE // OPTIMAL' | 'ONLINE // ACTIVE' | 'ONLINE // STANDBY';
  greeting: string;
  dailySummary: string;
  studyReminder: string;
  habitInsight: string;
  nextSuggestions: string[];
  dailyReviewSummary: string;
}

export function generateNoxReport(data: AppData, now: Date = new Date()): NoxReport {
  const todayKey = getLocalDateKey(now);
  const hour = now.getHours();
  const name = data.settings.displayName || 'Operator';

  const greeting =
    hour < 12
      ? `Good morning, ${name}. Systems initialized.`
      : hour < 17
      ? `Good afternoon, ${name}. Stay steady on the mission.`
      : `Good evening, ${name}. Time to consolidate today's progress.`;

  // Today's study
  const todayStudyMins = data.studySessions
    .filter((s) => s.date === todayKey)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const targetMins = data.settings.dailyStudyTargetMinutes;
  const remainingStudy = Math.max(0, targetMins - todayStudyMins);
  const studyPct = targetMins > 0 ? Math.min(100, Math.round((todayStudyMins / targetMins) * 100)) : 0;

  // Today's habits
  const totalHabits = data.habits.length;
  const completedHabitIds = data.habitCompletions[todayKey] || [];
  const completedHabitsCount = data.habits.filter((h) => completedHabitIds.includes(h.id)).length;
  const habitPct = totalHabits > 0 ? Math.round((completedHabitsCount / totalHabits) * 100) : 0;
  const streak = calculateCurrentStreak(data.habitCompletions, totalHabits, todayKey);

  // Today's routine
  const totalRoutine = data.routineItems.length;
  const completedRoutineIds = data.routineCompletions[todayKey] || [];
  const completedRoutineCount = data.routineItems.filter((r) => completedRoutineIds.includes(r.id)).length;

  // Overall daily completion
  const overallPct = Math.round(
    (studyPct + habitPct + (totalRoutine > 0 ? (completedRoutineCount / totalRoutine) * 100 : 100)) / 3
  );

  const systemStatus: NoxReport['systemStatus'] =
    overallPct >= 75 ? 'ONLINE // OPTIMAL' : overallPct >= 30 ? 'ONLINE // ACTIVE' : 'ONLINE // STANDBY';

  const dailySummary = `Today's execution is at ${overallPct}%. You have logged ${formatDurationMinutes(
    todayStudyMins
  )} of your ${formatDurationMinutes(targetMins)} study target and completed ${completedHabitsCount}/${totalHabits} habits.`;

  let studyReminder = '';
  if (remainingStudy === 0) {
    studyReminder = `Daily study target (${formatDurationMinutes(targetMins)}) reached. Great consistency—focus on light revision or rest.`;
  } else if (hour >= 20) {
    studyReminder = `${formatDurationMinutes(remainingStudy)} remaining on today's study target. Consider one focused 25-minute block before winding down.`;
  } else {
    studyReminder = `${formatDurationMinutes(remainingStudy)} remaining to hit your ${formatDurationMinutes(targetMins)} target. A ${
      remainingStudy >= 50 ? '50-minute' : '25-minute'
    } focus block will move the needle.`;
  }

  // Habit insight from last 7 days
  const last7 = getLastNDays(7, todayKey);
  let habitInsight = 'Log your daily habits to unlock 7-day pattern insights.';
  if (totalHabits > 0) {
    const countsByHabit = data.habits.map((h) => ({
      title: h.title,
      count: last7.filter((d) => (data.habitCompletions[d] || []).includes(h.id)).length,
    }));
    const anyLogged = countsByHabit.some((c) => c.count > 0);
    if (anyLogged) {
      countsByHabit.sort((a, b) => b.count - a.count);
      const best = countsByHabit[0];
      habitInsight = `Active streak: ${streak} day${streak === 1 ? '' : 's'}. Your most consistent habit over the last 7 days is "${best.title}" (${best.count}/7 days).`;
    }
  }

  // Suggestions based on incomplete tasks
  const nextSuggestions: string[] = [];
  const incompleteHabits = data.habits.filter((h) => !completedHabitIds.includes(h.id));
  if (incompleteHabits.length > 0) {
    nextSuggestions.push(`Complete habit: "${incompleteHabits[0].title}"`);
  }
  const incompleteRoutine = data.routineItems.filter((r) => !completedRoutineIds.includes(r.id));
  if (incompleteRoutine.length > 0) {
    nextSuggestions.push(`Next routine block: ${incompleteRoutine[0].title} (${incompleteRoutine[0].time})`);
  }
  if (remainingStudy > 0) {
    nextSuggestions.push(`Start a ${remainingStudy >= 50 ? '50m' : '25m'} study session (${formatDurationMinutes(remainingStudy)} left today).`);
  }
  if (data.subjects.length === 0) {
    nextSuggestions.push('Add your first study subject in the Study module to organize chapters.');
  }
  const todayJournals = data.journalEntries.filter((j) => j.date === todayKey);
  if (todayJournals.length === 0 && hour >= 18) {
    nextSuggestions.push('Write a brief evening reflection in your private Journal.');
  }
  if (nextSuggestions.length === 0) {
    nextSuggestions.push('All primary targets for today are complete. Prepare for rest and tomorrow’s 6:00 AM start.');
  }

  const todayResets = data.reset15Sessions.filter((r) => r.date === todayKey).length;
  const dailyReviewSummary = [
    `Study: ${formatDurationMinutes(todayStudyMins)} / ${formatDurationMinutes(targetMins)} (${studyPct}%)`,
    `Habits: ${completedHabitsCount}/${totalHabits} (${habitPct}%)`,
    `Routine: ${completedRoutineCount}/${totalRoutine}`,
    `RESET-15 protocols used today: ${todayResets}`,
    `Journal entries today: ${todayJournals.length}`,
  ].join(' • ');

  return {
    systemStatus,
    greeting,
    dailySummary,
    studyReminder,
    habitInsight,
    nextSuggestions: nextSuggestions.slice(0, 4),
    dailyReviewSummary,
  };
}
