import type { AppData, NoxActionProposal, NoxMessage } from '../types';
import {
  calculateCurrentStreak,
  formatDurationMinutes,
  getLastNDays,
  getLocalDateKey,
} from './date';

export interface NoxHealthResponse {
  configured: boolean;
  provider?: string;
  model?: string;
}

export interface NoxApiError {
  code: string;
  message: string;
  status: number;
}

export function buildPermittedAppContext(data: AppData): Record<string, unknown> | null {
  if (!data.settings.noxShareAppContext) {
    return null;
  }

  const todayKey = getLocalDateKey();
  const last7 = getLastNDays(7, todayKey);

  const todayStudyMinutes = data.studySessions
    .filter((s) => s.date === todayKey)
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const weeklyStudyMinutes = data.studySessions
    .filter((s) => last7.includes(s.date))
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const completedHabitIds = data.habitCompletions[todayKey] || [];
  const completedHabits = data.habits
    .filter((h) => completedHabitIds.includes(h.id))
    .map((h) => h.title);
  const pendingHabits = data.habits
    .filter((h) => !completedHabitIds.includes(h.id))
    .map((h) => h.title);

  const completedRoutineIds = data.routineCompletions[todayKey] || [];

  const ctx: Record<string, unknown> = {
    date: todayKey,
    displayName: data.settings.displayName,
    dailyMission: data.settings.dailyMission,
    study: {
      todayMinutes: todayStudyMinutes,
      dailyTargetMinutes: data.settings.dailyStudyTargetMinutes,
      remainingMinutes: Math.max(0, data.settings.dailyStudyTargetMinutes - todayStudyMinutes),
      weeklyMinutes: weeklyStudyMinutes,
      subjects: data.subjects.map((s) => ({
        name: s.name,
        targetHours: s.targetHours,
        chaptersCompleted: s.chapters.filter((c) => c.completed).length,
        chaptersTotal: s.chapters.length,
      })),
      recentSessions: data.studySessions.slice(0, 5).map((s) => ({
        date: s.date,
        subject: s.subjectName,
        topic: s.topic,
        durationMinutes: s.durationMinutes,
      })),
    },
    habits: {
      completedToday: completedHabits,
      pendingToday: pendingHabits,
      currentStreakDays: calculateCurrentStreak(data.habitCompletions, data.habits.length, todayKey),
    },
    routine: data.routineItems.map((r) => ({
      time: r.time,
      title: r.title,
      completedToday: completedRoutineIds.includes(r.id),
    })),
  };

  // Journal entries are NEVER included unless explicitly permitted by the user
  if (data.settings.noxShareJournal) {
    ctx.recentJournalEntries = data.journalEntries.slice(0, 5).map((j) => ({
      date: j.date,
      mood: j.mood,
      energyLevel: j.energyLevel,
      trigger: j.trigger,
      whatHappened: j.whatHappened,
      howResponded: j.howResponded,
      improvement: j.improvement,
    }));
  }

  return ctx;
}

export async function checkNoxHealth(): Promise<NoxHealthResponse> {
  try {
    const res = await fetch('/api/nox-health', { cache: 'no-store' });
    if (!res.ok) return { configured: false };
    const json = await res.json();
    return {
      configured: Boolean(json?.configured),
      provider: json?.provider,
      model: json?.model,
    };
  } catch {
    return { configured: false };
  }
}

interface RawToolCall {
  name: string;
  args: Record<string, unknown>;
}

function makeActionId(): string {
  return `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function mapToolCallsToProposals(toolCalls: RawToolCall[]): NoxActionProposal[] {
  const proposals: NoxActionProposal[] = [];
  for (const tc of toolCalls) {
    if (tc.name === 'start_study_timer') {
      const mins = Number(tc.args?.minutes) || 25;
      const validMins = mins === 50 || mins === 90 ? mins : 25;
      proposals.push({
        id: makeActionId(),
        type: 'start_study_timer',
        label: `Start ${validMins}-minute focus timer`,
        payload: { minutes: validMins, topic: tc.args?.topic || '' },
        requiresConfirmation: false,
        status: 'pending',
      });
    } else if (tc.name === 'show_today_progress') {
      proposals.push({
        id: makeActionId(),
        type: 'show_today_progress',
        label: "View today's progress summary",
        payload: {},
        requiresConfirmation: false,
        status: 'pending',
      });
    } else if (tc.name === 'show_incomplete_habits') {
      proposals.push({
        id: makeActionId(),
        type: 'show_incomplete_habits',
        label: 'Show pending habits',
        payload: {},
        requiresConfirmation: false,
        status: 'pending',
      });
    } else if (tc.name === 'show_daily_routine') {
      proposals.push({
        id: makeActionId(),
        type: 'show_daily_routine',
        label: 'Show daily routine',
        payload: {},
        requiresConfirmation: false,
        status: 'pending',
      });
    } else if (tc.name === 'navigate_to') {
      const route = String(tc.args?.route || 'dashboard');
      proposals.push({
        id: makeActionId(),
        type: 'navigate_to',
        label: `Open ${route.toUpperCase()}`,
        payload: { route },
        requiresConfirmation: false,
        status: 'pending',
      });
    } else if (tc.name === 'add_habit') {
      const title = String(tc.args?.title || '').trim();
      if (title) {
        proposals.push({
          id: makeActionId(),
          type: 'add_habit',
          label: `Add habit: "${title}"`,
          payload: {
            title,
            category: tc.args?.category || 'discipline',
            targetTime: tc.args?.targetTime || '',
          },
          requiresConfirmation: true,
          status: 'pending',
        });
      }
    } else if (tc.name === 'create_study_task') {
      const subjectName = String(tc.args?.subjectName || '').trim();
      if (subjectName) {
        proposals.push({
          id: makeActionId(),
          type: 'create_study_task',
          label: `Create study subject: "${subjectName}"`,
          payload: {
            subjectName,
            chapterTitle: tc.args?.chapterTitle || '',
            targetHours: Number(tc.args?.targetHours) || 10,
          },
          requiresConfirmation: true,
          status: 'pending',
        });
      }
    }
  }
  return proposals;
}

export async function sendToLiveNoxApi(
  messages: Pick<NoxMessage, 'role' | 'content'>[],
  appContext: Record<string, unknown> | null
): Promise<{ reply: string; actionProposals: NoxActionProposal[]; model?: string }> {
  let res: Response;
  try {
    res = await fetch('/api/nox-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, appContext }),
    });
  } catch {
    const err: NoxApiError = {
      code: 'NETWORK_ERROR',
      message: 'Network error: unable to reach the NOX AI backend.',
      status: 0,
    };
    throw err;
  }

  let json: Record<string, unknown> = {};
  try {
    json = await res.json();
  } catch {
    // ignore
  }

  if (!res.ok) {
    const err: NoxApiError = {
      code: String(json.error || 'API_ERROR'),
      message: String(json.message || `Request failed with status ${res.status}.`),
      status: res.status,
    };
    throw err;
  }

  const toolCalls = Array.isArray(json.toolCalls) ? (json.toolCalls as RawToolCall[]) : [];
  const proposals = mapToolCallsToProposals(toolCalls);
  const replyText =
    typeof json.reply === 'string' && json.reply.trim()
      ? json.reply.trim()
      : proposals.length > 0
      ? 'Prepared the requested action below.'
      : 'No response text returned by provider.';

  return {
    reply: replyText,
    actionProposals: proposals,
    model: typeof json.model === 'string' ? json.model : undefined,
  };
}

export function generateOfflineFallbackReply(
  userText: string,
  data: AppData
): { content: string; actionProposals: NoxActionProposal[] } {
  const q = userText.toLowerCase();
  const todayKey = getLocalDateKey();
  const last7 = getLastNDays(7, todayKey);

  const todayMins = data.studySessions
    .filter((s) => s.date === todayKey)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const targetMins = data.settings.dailyStudyTargetMinutes;
  const remainingMins = Math.max(0, targetMins - todayMins);
  const weeklyMins = data.studySessions
    .filter((s) => last7.includes(s.date))
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const completedHabitIds = data.habitCompletions[todayKey] || [];
  const pendingHabits = data.habits.filter((h) => !completedHabitIds.includes(h.id));
  const completedHabitsCount = data.habits.length - pendingHabits.length;

  const completedRoutineIds = data.routineCompletions[todayKey] || [];
  const pendingRoutine = data.routineItems.filter((r) => !completedRoutineIds.includes(r.id));

  const proposals: NoxActionProposal[] = [];

  if (q.includes('start') && (q.includes('50') || q.includes('focus') || q.includes('timer'))) {
    const mins = q.includes('50') ? 50 : q.includes('90') ? 90 : 25;
    proposals.push({
      id: makeActionId(),
      type: 'start_study_timer',
      label: `Start ${mins}-minute focus timer`,
      payload: { minutes: mins, topic: '' },
      requiresConfirmation: false,
      status: 'pending',
    });
    return {
      content: `[Offline Fallback Mode] Live AI requires a backend API key. I can still start your ${mins}-minute focus timer directly—use the action button below.`,
      actionProposals: proposals,
    };
  }

  if (q.includes('open journal') || q.includes('journal')) {
    proposals.push({
      id: makeActionId(),
      type: 'navigate_to',
      label: 'Open Journal',
      payload: { route: 'journal' },
      requiresConfirmation: false,
      status: 'pending',
    });
  }

  if (q.includes('analytics')) {
    proposals.push({
      id: makeActionId(),
      type: 'navigate_to',
      label: 'Open Analytics',
      payload: { route: 'analytics' },
      requiresConfirmation: false,
      status: 'pending',
    });
  }

  if (q.includes('add habit')) {
    const match = userText.match(/add habit[:\s]+(.+)/i);
    const habitTitle = match ? match[1].trim() : 'Evening Review';
    proposals.push({
      id: makeActionId(),
      type: 'add_habit',
      label: `Add habit: "${habitTitle}"`,
      payload: { title: habitTitle, category: 'discipline' },
      requiresConfirmation: true,
      status: 'pending',
    });
    return {
      content: `[Offline Fallback Mode] Please confirm below if you want me to add "${habitTitle}" to your daily habits.`,
      actionProposals: proposals,
    };
  }

  if (q.includes('studied') || q.includes('study') || q.includes('progress') || q.includes('analyse')) {
    const summary = `You have completed ${formatDurationMinutes(
      todayMins
    )} out of your ${formatDurationMinutes(targetMins)} daily study target (${formatDurationMinutes(
      remainingMins
    )} remaining). Habits: ${completedHabitsCount}/${
      data.habits.length
    } completed today. Weekly study total (7d): ${formatDurationMinutes(weeklyMins)}.`;

    if (remainingMins > 0) {
      proposals.push({
        id: makeActionId(),
        type: 'start_study_timer',
        label: `Start ${remainingMins >= 50 ? 50 : 25}-minute focus timer`,
        payload: { minutes: remainingMins >= 50 ? 50 : 25, topic: '' },
        requiresConfirmation: false,
        status: 'pending',
      });
    }
    return {
      content: `[Offline Fallback Mode — Live AI requires NOX_AI_API_KEY]\n\n${summary}`,
      actionProposals: proposals,
    };
  }

  if (q.includes('habit')) {
    const pendingList =
      pendingHabits.length > 0
        ? pendingHabits.map((h) => `• ${h.title}`).join('\n')
        : 'All habits for today are complete.';
    proposals.push({
      id: makeActionId(),
      type: 'navigate_to',
      label: 'Open Habits',
      payload: { route: 'habits' },
      requiresConfirmation: false,
      status: 'pending',
    });
    return {
      content: `[Offline Fallback Mode — Live AI requires NOX_AI_API_KEY]\n\nPending habits today (${pendingHabits.length}/${data.habits.length} remaining):\n${pendingList}`,
      actionProposals: proposals,
    };
  }

  if (q.includes('routine')) {
    const list = data.routineItems.map((r) => `• ${r.time} — ${r.title}`).join('\n');
    proposals.push({
      id: makeActionId(),
      type: 'navigate_to',
      label: 'Open Routine',
      payload: { route: 'routine' },
      requiresConfirmation: false,
      status: 'pending',
    });
    return {
      content: `[Offline Fallback Mode — Live AI requires NOX_AI_API_KEY]\n\nToday's Routine (${pendingRoutine.length} blocks remaining):\n${list}`,
      actionProposals: proposals,
    };
  }

  if (q.includes('lost focus') || q.includes('regain focus') || q.includes('distract')) {
    proposals.push({
      id: makeActionId(),
      type: 'navigate_to',
      label: 'Open RESET-15',
      payload: { route: 'reset15' },
      requiresConfirmation: false,
      status: 'pending',
    });
    proposals.push({
      id: makeActionId(),
      type: 'start_study_timer',
      label: 'Start 25-minute focus timer',
      payload: { minutes: 25, topic: '' },
      requiresConfirmation: false,
      status: 'pending',
    });
    return {
      content:
        '[Offline Fallback Mode — Live AI requires NOX_AI_API_KEY]\n\nOne difficult moment does not erase your progress. Step away from the distraction for a moment, use RESET-15 if needed, or restart with one manageable 25-minute block.',
      actionProposals: proposals,
    };
  }

  return {
    content: `[Offline Fallback Mode — Live AI requires NOX_AI_API_KEY on the backend]\n\nCurrent snapshot: ${formatDurationMinutes(
      todayMins
    )}/${formatDurationMinutes(targetMins)} study completed today, ${completedHabitsCount}/${
      data.habits.length
    } habits done. Ask about your study progress, habits, routine, or use a quick action below.`,
    actionProposals: proposals,
  };
}
