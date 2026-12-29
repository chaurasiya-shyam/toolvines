/**
 * ToolVines Shared API Cache Utility
 *
 * Provides localStorage-based caching with configurable TTLs for all tools
 * that make external API calls. Falls back gracefully when cache or API fails.
 */

export const TV_CACHE_KEYS = {
  WORLDBANK_PREFIX: 'tv_worldbank_', // + countryCode + '_' + indicatorCode
  CURRENCY_RATES: 'tv_currency_rates_cache',
  CURRENCY_RATES_TIME: 'tv_currency_rates_timestamp',
  SATELLITE_TLES: 'tv_satellite_tles',
  HOLIDAYS_PREFIX: 'tv_holidays_', // + countryCode + '_' + year
} as const;

/** TTLs in milliseconds */
export const TV_CACHE_TTL = {
  CURRENCY: 12 * 60 * 60 * 1000,      // 12 hours (twice daily)
  WORLDBANK: 24 * 60 * 60 * 1000,      // 24 hours
  HOLIDAYS: 30 * 24 * 60 * 60 * 1000,  // 30 days
} as const;

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

/**
 * Read a cached value from localStorage. Returns null if not found or expired.
 */
export function readCache<T>(key: string, ttlMs: number): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const entry: CacheEntry<T> = JSON.parse(raw);
    if (!entry?.data || !entry?.timestamp) return null;
    if (Date.now() - entry.timestamp > ttlMs) return null; // expired
    return entry.data;
  } catch {
    return null;
  }
}

/**
 * Read a cached value that may be expired (used as stale fallback).
 */
export function readExpiredCache<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const entry: CacheEntry<T> = JSON.parse(raw);
    return entry?.data ?? null;
  } catch {
    return null;
  }
}

/**
 * Write a value to localStorage cache with the current timestamp.
 */
export function writeCache<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    const entry: CacheEntry<T> = { data, timestamp: Date.now() };
    localStorage.setItem(key, JSON.stringify(entry));
  } catch (e) {
    console.warn('[apiCache] localStorage write failed:', e);
  }
}

/**
 * Remove a specific cache entry.
 */
export function clearCache(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(key);
  } catch {}
}

/**
 * Returns a user-facing generic infrastructure error message.
 * Used when an API call fails and no cached data is available.
 */
export function getInfraErrorMsg(toolName: string): string {
  return `We're experiencing a temporary issue fetching live data for ${toolName}. This is likely a network or service provider issue. Please try again shortly.`;
}

/**
 * Returns a short user-facing "stale data" banner message when falling back to expired cache.
 */
export function getStaleCacheMsg(timestamp: number): string {
  const d = new Date(timestamp);
  const fmt = d.toLocaleString(undefined, {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
  return `Using saved data from ${fmt}. Live refresh failed.`;
}
