import { openDB, type IDBPDatabase } from 'idb';
import type { AppData } from '../types';
import { createDefaultAppData, DEFAULT_SETTINGS } from './defaults';

const DB_NAME = 'project-reset-nox-db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'primary';
const LS_FALLBACK_KEY = 'project_reset_1_0_fallback';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    });
  }
  return dbPromise;
}

export async function loadAppData(): Promise<AppData> {
  try {
    const db = await getDb();
    const data = await db.get(STORE_NAME, STATE_KEY);
    if (data && typeof data === 'object') {
      return sanitizeAppData(data);
    }
  } catch {
    // Fallback to localStorage if IndexedDB is unavailable
  }

  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      return sanitizeAppData(JSON.parse(raw));
    }
  } catch {
    // Ignore parse error
  }

  const fresh = createDefaultAppData();
  await saveAppData(fresh);
  return fresh;
}

export async function saveAppData(data: AppData): Promise<void> {
  try {
    const db = await getDb();
    await db.put(STORE_NAME, data, STATE_KEY);
  } catch {
    // Fallback to localStorage
  }
  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

export async function resetAllAppData(): Promise<AppData> {
  const fresh = createDefaultAppData();
  await saveAppData(fresh);
  return fresh;
}

export function sanitizeAppData(raw: unknown): AppData {
  const base = createDefaultAppData();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<AppData>;

  return {
    version: typeof obj.version === 'number' ? obj.version : 1,
    settings: {
      ...DEFAULT_SETTINGS,
      ...(obj.settings && typeof obj.settings === 'object' ? obj.settings : {}),
      dailyStudyTargetMinutes:
        typeof obj.settings?.dailyStudyTargetMinutes === 'number' &&
        obj.settings.dailyStudyTargetMinutes >= 15 &&
        obj.settings.dailyStudyTargetMinutes <= 960
          ? obj.settings.dailyStudyTargetMinutes
          : DEFAULT_SETTINGS.dailyStudyTargetMinutes,
    },
    subjects: Array.isArray(obj.subjects) ? obj.subjects : base.subjects,
    studySessions: Array.isArray(obj.studySessions) ? obj.studySessions : [],
    habits: Array.isArray(obj.habits) ? obj.habits : base.habits,
    habitCompletions:
      obj.habitCompletions && typeof obj.habitCompletions === 'object'
        ? obj.habitCompletions
        : {},
    routineItems: Array.isArray(obj.routineItems) ? obj.routineItems : base.routineItems,
    routineCompletions:
      obj.routineCompletions && typeof obj.routineCompletions === 'object'
        ? obj.routineCompletions
        : {},
    journalEntries: Array.isArray(obj.journalEntries) ? obj.journalEntries : [],
    reset15Sessions: Array.isArray(obj.reset15Sessions) ? obj.reset15Sessions : [],
    noxConversations: Array.isArray(obj.noxConversations) ? obj.noxConversations : [],
  };
}

export function validateImportedJson(jsonText: string): { valid: true; data: AppData } | { valid: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: 'Invalid JSON structure: expected an object.' };
    }
    if (!('settings' in parsed) || !('habits' in parsed)) {
      return { valid: false, error: 'File does not look like a PROJECT RESET 1.0 backup.' };
    }
    return { valid: true, data: sanitizeAppData(parsed) };
  } catch {
    return { valid: false, error: 'Could not parse JSON file. Please check the file format.' };
  }
}
