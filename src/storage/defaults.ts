import type { AppData, Habit, RoutineItem, UserSettings } from '../types';

export const DEFAULT_SETTINGS: UserSettings = {
  displayName: 'Operator',
  dailyStudyTargetMinutes: 240, // 4 hours default
  wakeUpTime: '06:00',
  sleepTime: '22:30',
  soundEnabled: true,
  introEnabled: true,
  introSoundEnabled: false,
  noxShareAppContext: true,
  noxShareJournal: false,
  particleQuality: 'auto',
  theme: 'obsidian',
  dailyMission: 'Complete deep study blocks, honor core habits, and protect focus.',
};

export const DEFAULT_HABITS: Habit[] = [
  {
    id: 'hab-wake-6am',
    title: 'Wake up at 6:00 AM',
    category: 'discipline',
    targetTime: '06:00',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'hab-morning-routine',
    title: 'Morning routine',
    category: 'discipline',
    targetTime: '06:15',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'hab-study',
    title: 'Study',
    category: 'study',
    targetTime: '07:00',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'hab-physical-activity',
    title: 'Physical activity',
    category: 'health',
    targetTime: '17:30',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'hab-drink-water',
    title: 'Drink sufficient water',
    category: 'health',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'hab-reduce-screen',
    title: 'Reduce unnecessary screen time',
    category: 'mindfulness',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'hab-night-review',
    title: 'Night review',
    category: 'mindfulness',
    targetTime: '21:30',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'hab-sleep-1030',
    title: 'Sleep at 10:30 PM',
    category: 'health',
    targetTime: '22:30',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

export const DEFAULT_ROUTINE_ITEMS: RoutineItem[] = [
  {
    id: 'rt-0600',
    time: '06:00',
    endTime: '06:15',
    title: 'Wake up',
    description: 'Hydrate immediately, avoid phone scrolling, step into daylight.',
    category: 'routine',
  },
  {
    id: 'rt-0615',
    time: '06:15',
    endTime: '07:00',
    title: 'Morning routine',
    description: 'Freshen up, light stretching, breakfast, and review daily mission.',
    category: 'routine',
  },
  {
    id: 'rt-0700',
    time: '07:00',
    endTime: '09:00',
    title: 'Study session',
    description: 'High-focus deep work block on priority subject.',
    category: 'study',
  },
  {
    id: 'rt-0900',
    time: '09:00',
    endTime: '13:00',
    title: 'Break and daily activities',
    description: 'Rest, meals, errands, and personal responsibilities.',
    category: 'break',
  },
  {
    id: 'rt-1400',
    time: '14:00',
    endTime: '17:00',
    title: 'Study and personal responsibilities',
    description: 'Structured afternoon study session and task execution.',
    category: 'study',
  },
  {
    id: 'rt-1730',
    time: '17:30',
    endTime: '19:30',
    title: 'Exercise and revision',
    description: 'Physical training followed by light concept revision.',
    category: 'health',
  },
  {
    id: 'rt-2130',
    time: '21:30',
    endTime: '22:15',
    title: 'Daily review',
    description: 'Log habits, journal reflections, and prepare tomorrow’s plan.',
    category: 'review',
  },
  {
    id: 'rt-2230',
    time: '22:30',
    endTime: '06:00',
    title: 'Sleep',
    description: 'Devices away. Consistent recovery for tomorrow.',
    category: 'routine',
  },
];

export function createDefaultAppData(): AppData {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    subjects: [],
    studySessions: [],
    habits: DEFAULT_HABITS.map((h) => ({ ...h })),
    habitCompletions: {},
    routineItems: DEFAULT_ROUTINE_ITEMS.map((r) => ({ ...r })),
    routineCompletions: {},
    journalEntries: [],
    reset15Sessions: [],
    noxConversations: [],
  };
}
