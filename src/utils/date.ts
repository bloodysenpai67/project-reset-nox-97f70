export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return getLocalDateKey(dt);
}

export function getLastNDays(n: number, endDateKey: string = getLocalDateKey()): string[] {
  const result: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    result.push(addDays(endDateKey, -i));
  }
  return result;
}

export function getCurrentWeekDays(refDate: Date = new Date()): string[] {
  const day = refDate.getDay(); // 0=Sun..6=Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  const monday = new Date(refDate);
  monday.setDate(refDate.getDate() + diffToMon);
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(monday);
    dt.setDate(monday.getDate() + i);
    days.push(getLocalDateKey(dt));
  }
  return days;
}

export function formatShortDay(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatDisplayDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTime12h(time24: string): string {
  if (!time24 || !time24.includes(':')) return time24;
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatDurationMinutes(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatTimerSeconds(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Calculates current streak of days where at least 1 habit was completed (or >= 50% if strict=false).
 * Never punishes: if today has 0 completions yet, checks from yesterday so active streak stays visible until day ends.
 */
export function calculateCurrentStreak(
  habitCompletions: Record<string, string[]>,
  totalHabits: number,
  todayKey: string = getLocalDateKey()
): number {
  if (totalHabits === 0) return 0;
  let streak = 0;
  let cursor = todayKey;

  const todayCount = (habitCompletions[todayKey] || []).length;
  if (todayCount === 0) {
    cursor = addDays(todayKey, -1);
  }

  for (let i = 0; i < 3650; i++) {
    const completed = (habitCompletions[cursor] || []).length;
    if (completed > 0) {
      streak++;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function calculateLongestStreak(habitCompletions: Record<string, string[]>): number {
  const activeDates = Object.keys(habitCompletions)
    .filter((k) => (habitCompletions[k] || []).length > 0)
    .sort();

  if (activeDates.length === 0) return 0;

  let longest = 1;
  let current = 1;
  for (let i = 1; i < activeDates.length; i++) {
    if (addDays(activeDates[i - 1], 1) === activeDates[i]) {
      current++;
      if (current > longest) longest = current;
    } else {
      current = 1;
    }
  }
  return longest;
}

export function calculateHabitStreak(
  habitId: string,
  habitCompletions: Record<string, string[]>,
  todayKey: string = getLocalDateKey()
): number {
  let streak = 0;
  let cursor = todayKey;
  if (!(habitCompletions[todayKey] || []).includes(habitId)) {
    cursor = addDays(todayKey, -1);
  }
  for (let i = 0; i < 3650; i++) {
    if ((habitCompletions[cursor] || []).includes(habitId)) {
      streak++;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}
