export type NavRoute =
  | 'dashboard'
  | 'nox'
  | 'study'
  | 'reset15'
  | 'habits'
  | 'routine'
  | 'journal'
  | 'analytics'
  | 'settings';

export type ThemePreset = 'obsidian' | 'crimson' | 'slate';
export type ParticleQualitySetting = 'auto' | 'high' | 'medium' | 'low' | 'off';

export interface UserSettings {
  displayName: string;
  dailyStudyTargetMinutes: number; // default 240 (4 hours)
  wakeUpTime: string; // "06:00"
  sleepTime: string; // "22:30"
  soundEnabled: boolean;
  introEnabled: boolean;
  introSoundEnabled: boolean;
  noxShareAppContext: boolean;
  noxShareJournal: boolean;
  particleQuality: ParticleQualitySetting;
  theme: ThemePreset;
  dailyMission: string;
}

export interface StudyChapter {
  id: string;
  title: string;
  completed: boolean;
}

export interface StudySubject {
  id: string;
  name: string;
  color: string;
  targetHours: number;
  chapters: StudyChapter[];
  createdAt: string;
}

export interface StudySession {
  id: string;
  subjectId: string;
  subjectName: string;
  topic: string;
  durationMinutes: number; // actual elapsed study minutes (never counts paused time)
  presetMinutes: number;
  date: string; // YYYY-MM-DD
  startedAt: string; // ISO
  completedAt: string; // ISO
  completedFull: boolean;
}

export interface Habit {
  id: string;
  title: string;
  category: 'discipline' | 'study' | 'health' | 'mindfulness';
  targetTime?: string;
  createdAt: string;
}

export interface RoutineItem {
  id: string;
  time: string; // "06:00" (24h format for sorting)
  endTime?: string;
  title: string;
  description: string;
  category: 'routine' | 'study' | 'health' | 'break' | 'review';
}

export type MoodType =
  | 'Focused'
  | 'Calm'
  | 'Motivated'
  | 'Neutral'
  | 'Tired'
  | 'Stressed'
  | 'Distracted';

export interface JournalEntry {
  id: string;
  createdAt: string; // ISO
  date: string; // YYYY-MM-DD
  mood: MoodType;
  energyLevel: number; // 1-10
  trigger: string;
  whatHappened: string;
  howResponded: string;
  improvement: string;
}

export interface Reset15Session {
  id: string;
  date: string; // YYYY-MM-DD
  startedAt: string; // ISO
  completedAt: string; // ISO
  durationSeconds: number;
  completedFull: boolean;
  triggerNote: string;
  nextAction: string;
  reflection: string;
}

export type NoxActionType =
  | 'start_study_timer'
  | 'show_today_progress'
  | 'show_incomplete_habits'
  | 'add_habit'
  | 'create_study_task'
  | 'navigate_to'
  | 'show_daily_routine';

export interface NoxActionProposal {
  id: string;
  type: NoxActionType;
  label: string;
  payload: Record<string, unknown>;
  requiresConfirmation: boolean;
  status: 'pending' | 'executed' | 'cancelled';
}

export interface NoxMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string; // ISO
  mode?: 'live-ai' | 'offline-fallback';
  actionProposals?: NoxActionProposal[];
}

export interface NoxConversation {
  id: string;
  title: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
  messages: NoxMessage[];
}

export interface AppData {
  version: number;
  settings: UserSettings;
  subjects: StudySubject[];
  studySessions: StudySession[];
  habits: Habit[];
  habitCompletions: Record<string, string[]>; // date -> habitId[]
  routineItems: RoutineItem[];
  routineCompletions: Record<string, string[]>; // date -> routineId[]
  journalEntries: JournalEntry[];
  reset15Sessions: Reset15Session[];
  noxConversations: NoxConversation[];
}

export interface ActiveTimerState {
  mode: 'idle' | 'running' | 'paused';
  presetMinutes: number;
  subjectId: string;
  topic: string;
  remainingSeconds: number;
  elapsedActiveSeconds: number;
  startedAt: string | null;
}

export interface Reset15TimerState {
  mode: 'idle' | 'running' | 'paused' | 'completed';
  remainingSeconds: number;
  elapsedActiveSeconds: number;
  startedAt: string | null;
}
