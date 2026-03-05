import type { Session } from '@/types/session';

const SESSIONS_KEY = 'massive-focus:sessions';
const SETTINGS_KEY = 'massive-focus:settings';

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

// ---- Sessions ----

export function saveSessions(sessions: Session[]): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch (e) {
    console.error('Failed to save sessions to localStorage:', e);
  }
}

export function loadSessions(): Session[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Session[];
  } catch {
    return [];
  }
}

export function saveSession(session: Session): void {
  const sessions = loadSessions();
  const index = sessions.findIndex((s) => s.id === session.id);
  if (index >= 0) {
    sessions[index] = session;
  } else {
    sessions.unshift(session);
  }
  saveSessions(sessions);
}

export function getSession(id: string): Session | null {
  const sessions = loadSessions();
  return sessions.find((s) => s.id === id) ?? null;
}

export function deleteSession(id: string): void {
  const sessions = loadSessions();
  saveSessions(sessions.filter((s) => s.id !== id));
}

// ---- Settings ----

export interface AppSettings {
  apiKey: string;
  defaultModelId: string;
  defaultTemperature: number;
}

const DEFAULT_SETTINGS: AppSettings = {
  apiKey: '',
  defaultModelId: 'anthropic/claude-sonnet-4',
  defaultTemperature: 0.8,
};

export function loadSettings(): AppSettings {
  if (!isBrowser()) return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings to localStorage:', e);
  }
}

// ---- Storage health ----

export function getStorageUsage(): { usedBytes: number; estimatedCapacity: number; percentUsed: number } {
  if (!isBrowser()) return { usedBytes: 0, estimatedCapacity: 5 * 1024 * 1024, percentUsed: 0 };

  let usedBytes = 0;
  for (const key in localStorage) {
    if (Object.prototype.hasOwnProperty.call(localStorage, key)) {
      usedBytes += localStorage.getItem(key)?.length ?? 0;
    }
  }
  // Multiply by 2 for UTF-16 encoding
  usedBytes *= 2;

  const estimatedCapacity = 5 * 1024 * 1024; // 5MB typical limit
  return {
    usedBytes,
    estimatedCapacity,
    percentUsed: Math.round((usedBytes / estimatedCapacity) * 100),
  };
}
