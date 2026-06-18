'use client';

export interface ActivityLogItem {
  id: string;
  toolId: string;
  actionType: string;
  details?: string;
  timestamp: number;
}

const RECENTLY_USED_KEY = 'tv_recently_used';
const FAVORITES_KEY = 'tv_favorites';
const ACTIVITY_LOGS_KEY = 'tv_activity_logs';

function safeGet(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, value);
  } catch {}
}

export function addToRecentlyUsed(toolId: string) {
  const current = getRecentlyUsed();
  const filtered = current.filter((id) => id !== toolId);
  const updated = [toolId, ...filtered].slice(0, 5); // cap at 5
  safeSet(RECENTLY_USED_KEY, JSON.stringify(updated));
}

export function getRecentlyUsed(): string[] {
  const data = safeGet(RECENTLY_USED_KEY);
  if (!data) return [];
  try {
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleFavorite(toolId: string): boolean {
  const current = getFavorites();
  const exists = current.includes(toolId);
  let updated: string[];
  if (exists) {
    updated = current.filter((id) => id !== toolId);
  } else {
    updated = [...current, toolId];
  }
  safeSet(FAVORITES_KEY, JSON.stringify(updated));
  return !exists;
}

export function isFavorite(toolId: string): boolean {
  return getFavorites().includes(toolId);
}

export function getFavorites(): string[] {
  const data = safeGet(FAVORITES_KEY);
  if (!data) return [];
  try {
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function logActivity(toolId: string, actionType: string, details?: string) {
  const newItem: ActivityLogItem = {
    id: `act-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    toolId,
    actionType,
    details,
    timestamp: Date.now(),
  };
  const logs = getActivityLogs();
  const updated = [newItem, ...logs].slice(0, 100); // Keep last 100 entries
  safeSet(ACTIVITY_LOGS_KEY, JSON.stringify(updated));
}

export function getActivityLogs(): ActivityLogItem[] {
  const data = safeGet(ACTIVITY_LOGS_KEY);
  if (!data) return [];
  try {
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
