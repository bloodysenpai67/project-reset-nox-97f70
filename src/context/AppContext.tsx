import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type {
  ActiveTimerState,
  AppData,
  Habit,
  JournalEntry,
  NavRoute,
  NoxActionProposal,
  NoxConversation,
  NoxMessage,
  Reset15Session,
  Reset15TimerState,
  RoutineItem,
  StudySession,
  StudySubject,
  UserSettings,
} from '../types';
import { createDefaultAppData } from '../storage/defaults';
import { loadAppData, resetAllAppData, saveAppData } from '../storage/db';
import { getLocalDateKey } from '../utils/date';
import { playTacticalChime } from '../utils/sound';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface AppContextValue {
  data: AppData;
  isLoading: boolean;
  activeRoute: NavRoute;
  setActiveRoute: (route: NavRoute) => void;
  noxOpen: boolean;
  setNoxOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // PWA Install
  installPromptEvent: BeforeInstallPromptEvent | null;
  triggerPwaInstall: () => Promise<boolean>;
  isInstalledPwa: boolean;

  // Settings
  updateSettings: (patch: Partial<UserSettings>) => void;

  // Study Subjects & Chapters
  addSubject: (name: string, color: string, targetHours: number) => void;
  deleteSubject: (subjectId: string) => void;
  addChapter: (subjectId: string, title: string) => void;
  toggleChapter: (subjectId: string, chapterId: string) => void;
  deleteChapter: (subjectId: string, chapterId: string) => void;

  // Study Sessions & Focus Timer
  studyTimer: ActiveTimerState;
  setStudyPreset: (minutes: number) => void;
  setStudyMeta: (subjectId: string, topic: string) => void;
  startStudyTimer: () => void;
  pauseStudyTimer: () => void;
  resumeStudyTimer: () => void;
  resetStudyTimer: () => void;
  finishStudySessionEarly: () => void;
  logManualStudySession: (subjectId: string, topic: string, durationMinutes: number, date?: string) => void;
  deleteStudySession: (sessionId: string) => void;

  // RESET-15 Timer & Sessions
  reset15Timer: Reset15TimerState;
  startReset15: () => void;
  pauseReset15: () => void;
  resumeReset15: () => void;
  resetReset15: () => void;
  completeReset15: (triggerNote: string, nextAction: string, reflection: string) => void;

  // Habits
  addHabit: (title: string, category: Habit['category'], targetTime?: string) => void;
  updateHabit: (habitId: string, patch: Partial<Omit<Habit, 'id' | 'createdAt'>>) => void;
  deleteHabit: (habitId: string) => void;
  toggleHabitCompletion: (habitId: string, dateKey?: string) => void;

  // Routine
  addRoutineItem: (item: Omit<RoutineItem, 'id'>) => void;
  updateRoutineItem: (id: string, patch: Partial<Omit<RoutineItem, 'id'>>) => void;
  deleteRoutineItem: (id: string) => void;
  toggleRoutineCompletion: (id: string, dateKey?: string) => void;

  // Journal
  addJournalEntry: (entry: Omit<JournalEntry, 'id' | 'createdAt' | 'date'> & { date?: string }) => void;
  updateJournalEntry: (id: string, patch: Partial<Omit<JournalEntry, 'id' | 'createdAt'>>) => void;
  deleteJournalEntry: (id: string) => void;

  // Study Timer quick start
  startStudyTimerWithPreset: (minutes: number, topic?: string) => void;

  // NOX AI Conversations
  createNoxConversation: () => string;
  appendNoxMessage: (conversationId: string, message: NoxMessage) => void;
  updateNoxActionStatus: (
    conversationId: string,
    messageId: string,
    actionId: string,
    status: NoxActionProposal['status']
  ) => void;
  deleteNoxConversation: (conversationId: string) => void;
  clearNoxConversation: (conversationId: string) => void;
  clearAllNoxConversations: () => void;

  // Data Management
  importData: (newData: AppData) => void;
  resetAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const RESET_15_SECONDS = 15 * 60;

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppData>(() => createDefaultAppData());
  const [isLoading, setIsLoading] = useState(true);
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [noxOpen, setNoxOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // PWA install state
  const [installPromptEvent, setInstallPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalledPwa, setIsInstalledPwa] = useState(false);

  // Study Focus Timer
  const [studyTimer, setStudyTimer] = useState<ActiveTimerState>({
    mode: 'idle',
    presetMinutes: 25,
    subjectId: '',
    topic: '',
    remainingSeconds: 25 * 60,
    elapsedActiveSeconds: 0,
    startedAt: null,
  });
  const studyLastTickRef = useRef<number | null>(null);

  // RESET-15 Timer
  const [reset15Timer, setReset15Timer] = useState<Reset15TimerState>({
    mode: 'idle',
    remainingSeconds: RESET_15_SECONDS,
    elapsedActiveSeconds: 0,
    startedAt: null,
  });
  const reset15LastTickRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  // Load initial data from IndexedDB
  useEffect(() => {
    let mounted = true;
    loadAppData().then((loaded) => {
      if (mounted) {
        setData(loaded);
        setIsLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist data changes to IndexedDB
  useEffect(() => {
    if (!isLoading) {
      saveAppData(data);
    }
  }, [data, isLoading]);

  // Apply theme class to html
  useEffect(() => {
    const html = document.documentElement;
    html.classList.remove('theme-obsidian', 'theme-crimson', 'theme-slate');
    html.classList.add(`theme-${data.settings.theme || 'obsidian'}`);
  }, [data.settings.theme]);

  // PWA install listeners
  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalledPwa(true);
    }
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setIsInstalledPwa(true);
      setInstallPromptEvent(null);
      showToast('PROJECT RESET 1.0 installed as PWA.');
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, [showToast]);

  const triggerPwaInstall = useCallback(async () => {
    if (!installPromptEvent) return false;
    await installPromptEvent.prompt();
    const choice = await installPromptEvent.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPromptEvent(null);
      return true;
    }
    return false;
  }, [installPromptEvent]);

  // Save completed study session helper
  const recordStudySession = useCallback(
    (subjectId: string, topic: string, activeSeconds: number, presetMinutes: number, startedAt: string | null, completedFull: boolean) => {
      const minutes = Math.max(1, Math.round(activeSeconds / 60));
      const subject = data.subjects.find((s) => s.id === subjectId);
      const nowIso = new Date().toISOString();
      const newSession: StudySession = {
        id: makeId('ses'),
        subjectId: subject?.id || 'general',
        subjectName: subject?.name || 'General Study',
        topic: topic.trim() || 'Focused Study Block',
        durationMinutes: minutes,
        presetMinutes,
        date: getLocalDateKey(),
        startedAt: startedAt || nowIso,
        completedAt: nowIso,
        completedFull,
      };
      setData((prev) => ({
        ...prev,
        studySessions: [newSession, ...prev.studySessions],
      }));
      if (data.settings.soundEnabled) {
        playTacticalChime('complete');
      }
      showToast(`Study session logged: ${minutes}m (${newSession.subjectName})`);
    },
    [data.subjects, data.settings.soundEnabled, showToast]
  );

  // Study Timer tick (uses real elapsed delta while running; paused time is never counted)
  useEffect(() => {
    if (studyTimer.mode !== 'running') {
      studyLastTickRef.current = null;
      return;
    }
    studyLastTickRef.current = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const last = studyLastTickRef.current ?? now;
      const deltaSec = Math.floor((now - last) / 1000);
      if (deltaSec <= 0) return;
      studyLastTickRef.current = last + deltaSec * 1000;

      setStudyTimer((prev) => {
        if (prev.mode !== 'running') return prev;
        const nextRemaining = Math.max(0, prev.remainingSeconds - deltaSec);
        const actualStep = prev.remainingSeconds - nextRemaining;
        const nextElapsed = prev.elapsedActiveSeconds + actualStep;

        if (nextRemaining === 0) {
          // Completed full session
          setTimeout(() => {
            recordStudySession(
              prev.subjectId,
              prev.topic,
              nextElapsed,
              prev.presetMinutes,
              prev.startedAt,
              true
            );
          }, 0);
          return {
            ...prev,
            mode: 'idle',
            remainingSeconds: prev.presetMinutes * 60,
            elapsedActiveSeconds: 0,
            startedAt: null,
          };
        }
        return {
          ...prev,
          remainingSeconds: nextRemaining,
          elapsedActiveSeconds: nextElapsed,
        };
      });
    }, 500);

    return () => window.clearInterval(interval);
  }, [studyTimer.mode, recordStudySession]);

  // RESET-15 Timer tick
  useEffect(() => {
    if (reset15Timer.mode !== 'running') {
      reset15LastTickRef.current = null;
      return;
    }
    reset15LastTickRef.current = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const last = reset15LastTickRef.current ?? now;
      const deltaSec = Math.floor((now - last) / 1000);
      if (deltaSec <= 0) return;
      reset15LastTickRef.current = last + deltaSec * 1000;

      setReset15Timer((prev) => {
        if (prev.mode !== 'running') return prev;
        const nextRemaining = Math.max(0, prev.remainingSeconds - deltaSec);
        const actualStep = prev.remainingSeconds - nextRemaining;
        const nextElapsed = prev.elapsedActiveSeconds + actualStep;

        if (nextRemaining === 0) {
          if (data.settings.soundEnabled) {
            setTimeout(() => playTacticalChime('calm'), 0);
          }
          return {
            ...prev,
            mode: 'completed',
            remainingSeconds: 0,
            elapsedActiveSeconds: nextElapsed,
          };
        }
        return {
          ...prev,
          remainingSeconds: nextRemaining,
          elapsedActiveSeconds: nextElapsed,
        };
      });
    }, 500);

    return () => window.clearInterval(interval);
  }, [reset15Timer.mode, data.settings.soundEnabled]);

  // Settings
  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  // Subjects & Chapters
  const addSubject = useCallback((name: string, color: string, targetHours: number) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const newSubject: StudySubject = {
      id: makeId('sub'),
      name: trimmed,
      color,
      targetHours: Math.max(1, targetHours),
      chapters: [],
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      subjects: [...prev.subjects, newSubject],
    }));
    showToast(`Added subject: ${trimmed}`);
  }, [showToast]);

  const deleteSubject = useCallback((subjectId: string) => {
    setData((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== subjectId),
    }));
  }, []);

  const addChapter = useCallback((subjectId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setData((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              chapters: [...s.chapters, { id: makeId('chap'), title: trimmed, completed: false }],
            }
          : s
      ),
    }));
  }, []);

  const toggleChapter = useCallback((subjectId: string, chapterId: string) => {
    setData((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              chapters: s.chapters.map((c) =>
                c.id === chapterId ? { ...c, completed: !c.completed } : c
              ),
            }
          : s
      ),
    }));
  }, []);

  const deleteChapter = useCallback((subjectId: string, chapterId: string) => {
    setData((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? { ...s, chapters: s.chapters.filter((c) => c.id !== chapterId) }
          : s
      ),
    }));
  }, []);

  // Study Timer controls
  const setStudyPreset = useCallback((minutes: number) => {
    setStudyTimer((prev) => {
      if (prev.mode !== 'idle') return prev;
      return {
        ...prev,
        presetMinutes: minutes,
        remainingSeconds: minutes * 60,
        elapsedActiveSeconds: 0,
      };
    });
  }, []);

  const setStudyMeta = useCallback((subjectId: string, topic: string) => {
    setStudyTimer((prev) => ({ ...prev, subjectId, topic }));
  }, []);

  const startStudyTimer = useCallback(() => {
    setStudyTimer((prev) => ({
      ...prev,
      mode: 'running',
      startedAt: prev.startedAt || new Date().toISOString(),
    }));
  }, []);

  const pauseStudyTimer = useCallback(() => {
    setStudyTimer((prev) => (prev.mode === 'running' ? { ...prev, mode: 'paused' } : prev));
  }, []);

  const resumeStudyTimer = useCallback(() => {
    setStudyTimer((prev) => (prev.mode === 'paused' ? { ...prev, mode: 'running' } : prev));
  }, []);

  const resetStudyTimer = useCallback(() => {
    setStudyTimer((prev) => ({
      ...prev,
      mode: 'idle',
      remainingSeconds: prev.presetMinutes * 60,
      elapsedActiveSeconds: 0,
      startedAt: null,
    }));
  }, []);

  const finishStudySessionEarly = useCallback(() => {
    setStudyTimer((prev) => {
      if (prev.elapsedActiveSeconds >= 60) {
        recordStudySession(
          prev.subjectId,
          prev.topic,
          prev.elapsedActiveSeconds,
          prev.presetMinutes,
          prev.startedAt,
          false
        );
      } else {
        showToast('Session reset (minimum 1 active minute required to log).');
      }
      return {
        ...prev,
        mode: 'idle',
        remainingSeconds: prev.presetMinutes * 60,
        elapsedActiveSeconds: 0,
        startedAt: null,
      };
    });
  }, [recordStudySession, showToast]);

  const logManualStudySession = useCallback(
    (subjectId: string, topic: string, durationMinutes: number, date?: string) => {
      const subject = data.subjects.find((s) => s.id === subjectId);
      const mins = Math.max(1, Math.round(durationMinutes));
      const nowIso = new Date().toISOString();
      const entry: StudySession = {
        id: makeId('ses'),
        subjectId: subject?.id || 'general',
        subjectName: subject?.name || 'General Study',
        topic: topic.trim() || 'Manual Study Log',
        durationMinutes: mins,
        presetMinutes: mins,
        date: date || getLocalDateKey(),
        startedAt: nowIso,
        completedAt: nowIso,
        completedFull: true,
      };
      setData((prev) => ({
        ...prev,
        studySessions: [entry, ...prev.studySessions],
      }));
      showToast(`Logged ${mins}m for ${entry.subjectName}`);
    },
    [data.subjects, showToast]
  );

  const deleteStudySession = useCallback((sessionId: string) => {
    setData((prev) => ({
      ...prev,
      studySessions: prev.studySessions.filter((s) => s.id !== sessionId),
    }));
  }, []);

  // RESET-15 controls
  const startReset15 = useCallback(() => {
    setReset15Timer((prev) => ({
      ...prev,
      mode: 'running',
      startedAt: prev.startedAt || new Date().toISOString(),
    }));
  }, []);

  const pauseReset15 = useCallback(() => {
    setReset15Timer((prev) => (prev.mode === 'running' ? { ...prev, mode: 'paused' } : prev));
  }, []);

  const resumeReset15 = useCallback(() => {
    setReset15Timer((prev) => (prev.mode === 'paused' ? { ...prev, mode: 'running' } : prev));
  }, []);

  const resetReset15 = useCallback(() => {
    setReset15Timer({
      mode: 'idle',
      remainingSeconds: RESET_15_SECONDS,
      elapsedActiveSeconds: 0,
      startedAt: null,
    });
  }, []);

  const completeReset15 = useCallback(
    (triggerNote: string, nextAction: string, reflection: string) => {
      const nowIso = new Date().toISOString();
      const elapsed = reset15Timer.elapsedActiveSeconds;
      const session: Reset15Session = {
        id: makeId('r15'),
        date: getLocalDateKey(),
        startedAt: reset15Timer.startedAt || nowIso,
        completedAt: nowIso,
        durationSeconds: elapsed > 0 ? elapsed : RESET_15_SECONDS,
        completedFull: reset15Timer.remainingSeconds === 0,
        triggerNote: triggerNote.trim(),
        nextAction: nextAction.trim(),
        reflection: reflection.trim(),
      };
      setData((prev) => ({
        ...prev,
        reset15Sessions: [session, ...prev.reset15Sessions],
      }));
      setReset15Timer({
        mode: 'idle',
        remainingSeconds: RESET_15_SECONDS,
        elapsedActiveSeconds: 0,
        startedAt: null,
      });
      showToast('RESET-15 protocol logged. Well handled.');
    },
    [reset15Timer, showToast]
  );

  // Habits
  const addHabit = useCallback(
    (title: string, category: Habit['category'], targetTime?: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const newHabit: Habit = {
        id: makeId('hab'),
        title: trimmed,
        category,
        targetTime: targetTime?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        habits: [...prev.habits, newHabit],
      }));
      showToast(`Habit added: ${trimmed}`);
    },
    [showToast]
  );

  const updateHabit = useCallback((habitId: string, patch: Partial<Omit<Habit, 'id' | 'createdAt'>>) => {
    setData((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => (h.id === habitId ? { ...h, ...patch } : h)),
    }));
  }, []);

  const deleteHabit = useCallback((habitId: string) => {
    setData((prev) => {
      const nextCompletions: Record<string, string[]> = {};
      for (const [dateKey, ids] of Object.entries(prev.habitCompletions)) {
        nextCompletions[dateKey] = ids.filter((id) => id !== habitId);
      }
      return {
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
        habitCompletions: nextCompletions,
      };
    });
  }, []);

  const toggleHabitCompletion = useCallback((habitId: string, dateKey: string = getLocalDateKey()) => {
    setData((prev) => {
      const current = prev.habitCompletions[dateKey] || [];
      const exists = current.includes(habitId);
      const updated = exists ? current.filter((id) => id !== habitId) : [...current, habitId];
      return {
        ...prev,
        habitCompletions: {
          ...prev.habitCompletions,
          [dateKey]: updated,
        },
      };
    });
  }, []);

  // Routine
  const addRoutineItem = useCallback(
    (item: Omit<RoutineItem, 'id'>) => {
      const newItem: RoutineItem = { ...item, id: makeId('rt') };
      setData((prev) => ({
        ...prev,
        routineItems: [...prev.routineItems, newItem].sort((a, b) => a.time.localeCompare(b.time)),
      }));
      showToast(`Routine block added: ${item.title}`);
    },
    [showToast]
  );

  const updateRoutineItem = useCallback((id: string, patch: Partial<Omit<RoutineItem, 'id'>>) => {
    setData((prev) => ({
      ...prev,
      routineItems: prev.routineItems
        .map((r) => (r.id === id ? { ...r, ...patch } : r))
        .sort((a, b) => a.time.localeCompare(b.time)),
    }));
  }, []);

  const deleteRoutineItem = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      routineItems: prev.routineItems.filter((r) => r.id !== id),
    }));
  }, []);

  const toggleRoutineCompletion = useCallback((id: string, dateKey: string = getLocalDateKey()) => {
    setData((prev) => {
      const current = prev.routineCompletions[dateKey] || [];
      const exists = current.includes(id);
      const updated = exists ? current.filter((x) => x !== id) : [...current, id];
      return {
        ...prev,
        routineCompletions: {
          ...prev.routineCompletions,
          [dateKey]: updated,
        },
      };
    });
  }, []);

  // Journal
  const addJournalEntry = useCallback(
    (entry: Omit<JournalEntry, 'id' | 'createdAt' | 'date'> & { date?: string }) => {
      const nowIso = new Date().toISOString();
      const newEntry: JournalEntry = {
        ...entry,
        id: makeId('jrn'),
        createdAt: nowIso,
        date: entry.date || getLocalDateKey(),
      };
      setData((prev) => ({
        ...prev,
        journalEntries: [newEntry, ...prev.journalEntries],
      }));
      showToast('Journal entry saved locally.');
    },
    [showToast]
  );

  const updateJournalEntry = useCallback((id: string, patch: Partial<Omit<JournalEntry, 'id' | 'createdAt'>>) => {
    setData((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((j) => (j.id === id ? { ...j, ...patch } : j)),
    }));
    showToast('Journal entry updated.');
  }, [showToast]);

  const deleteJournalEntry = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.filter((j) => j.id !== id),
    }));
  }, []);

  const startStudyTimerWithPreset = useCallback(
    (minutes: number, topic?: string) => {
      const validMins = minutes === 50 || minutes === 90 ? minutes : 25;
      setStudyTimer((prev) => ({
        ...prev,
        mode: 'running',
        presetMinutes: validMins,
        topic: topic !== undefined ? topic : prev.topic,
        remainingSeconds: validMins * 60,
        elapsedActiveSeconds: 0,
        startedAt: new Date().toISOString(),
      }));
      showToast(`Started ${validMins}-minute focus timer.`);
    },
    [showToast]
  );

  // NOX AI Conversations
  const createNoxConversation = useCallback((): string => {
    const id = makeId('nox');
    const nowIso = new Date().toISOString();
    const newConv: NoxConversation = {
      id,
      title: 'New Conversation',
      createdAt: nowIso,
      updatedAt: nowIso,
      messages: [],
    };
    setData((prev) => ({
      ...prev,
      noxConversations: [newConv, ...prev.noxConversations],
    }));
    return id;
  }, []);

  const appendNoxMessage = useCallback((conversationId: string, message: NoxMessage) => {
    const nowIso = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      noxConversations: prev.noxConversations.map((conv) => {
        if (conv.id !== conversationId) return conv;
        const nextMessages = [...conv.messages, message];
        const firstUser = nextMessages.find((m) => m.role === 'user');
        const nextTitle =
          conv.title === 'New Conversation' && firstUser
            ? firstUser.content.slice(0, 42) + (firstUser.content.length > 42 ? '…' : '')
            : conv.title;
        return {
          ...conv,
          title: nextTitle,
          updatedAt: nowIso,
          messages: nextMessages,
        };
      }),
    }));
  }, []);

  const updateNoxActionStatus = useCallback(
    (
      conversationId: string,
      messageId: string,
      actionId: string,
      status: NoxActionProposal['status']
    ) => {
      setData((prev) => ({
        ...prev,
        noxConversations: prev.noxConversations.map((conv) => {
          if (conv.id !== conversationId) return conv;
          return {
            ...conv,
            messages: conv.messages.map((msg) => {
              if (msg.id !== messageId || !msg.actionProposals) return msg;
              return {
                ...msg,
                actionProposals: msg.actionProposals.map((act) =>
                  act.id === actionId ? { ...act, status } : act
                ),
              };
            }),
          };
        }),
      }));
    },
    []
  );

  const deleteNoxConversation = useCallback((conversationId: string) => {
    setData((prev) => ({
      ...prev,
      noxConversations: prev.noxConversations.filter((c) => c.id !== conversationId),
    }));
  }, []);

  const clearNoxConversation = useCallback((conversationId: string) => {
    setData((prev) => ({
      ...prev,
      noxConversations: prev.noxConversations.map((c) =>
        c.id === conversationId
          ? { ...c, title: 'New Conversation', updatedAt: new Date().toISOString(), messages: [] }
          : c
      ),
    }));
  }, []);

  const clearAllNoxConversations = useCallback(() => {
    setData((prev) => ({
      ...prev,
      noxConversations: [],
    }));
    showToast('All NOX AI chat history cleared.');
  }, [showToast]);

  // Data Management
  const importData = useCallback(
    (newData: AppData) => {
      setData(newData);
      showToast('Backup imported successfully.');
    },
    [showToast]
  );

  const resetAllData = useCallback(async () => {
    const fresh = await resetAllAppData();
    setData(fresh);
    resetStudyTimer();
    resetReset15();
    showToast('All application data reset to defaults.');
  }, [resetStudyTimer, resetReset15, showToast]);

  return (
    <AppContext.Provider
      value={{
        data,
        isLoading,
        activeRoute,
        setActiveRoute,
        noxOpen,
        setNoxOpen,
        toastMessage,
        showToast,
        installPromptEvent,
        triggerPwaInstall,
        isInstalledPwa,
        updateSettings,
        addSubject,
        deleteSubject,
        addChapter,
        toggleChapter,
        deleteChapter,
        studyTimer,
        setStudyPreset,
        setStudyMeta,
        startStudyTimer,
        pauseStudyTimer,
        resumeStudyTimer,
        resetStudyTimer,
        finishStudySessionEarly,
        logManualStudySession,
        deleteStudySession,
        reset15Timer,
        startReset15,
        pauseReset15,
        resumeReset15,
        resetReset15,
        completeReset15,
        addHabit,
        updateHabit,
        deleteHabit,
        toggleHabitCompletion,
        addRoutineItem,
        updateRoutineItem,
        deleteRoutineItem,
        toggleRoutineCompletion,
        addJournalEntry,
        updateJournalEntry,
        deleteJournalEntry,
        startStudyTimerWithPreset,
        createNoxConversation,
        appendNoxMessage,
        updateNoxActionStatus,
        deleteNoxConversation,
        clearNoxConversation,
        clearAllNoxConversations,
        importData,
        resetAllData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
