/**
 * Recovery for stale JavaScript chunks.
 *
 * After a deploy, a page that was loaded (or cached at the edge) before the deploy can ask for a
 * code-split chunk whose hashed filename no longer matches the current build. The import fails
 * with a ChunkLoadError. A single full reload fetches fresh HTML that points at the new chunks.
 * The reload happens at most once per RELOAD_GUARD_MS so a genuinely broken chunk cannot loop.
 */

const RELOAD_GUARD_KEY = 'tv:chunk-reload-at';
const RELOAD_GUARD_MS = 30_000;

const CHUNK_ERROR_PATTERNS = [
  /ChunkLoadError/i,
  /Loading chunk [\w-]+ failed/i,
  /Loading CSS chunk [\w-]+ failed/i,
  /Failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /Importing a module script failed/i,
];

export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const name = typeof error === 'object' && error !== null && 'name' in error ? String((error as { name?: unknown }).name ?? '') : '';
  const message =
    typeof error === 'string'
      ? error
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message?: unknown }).message ?? '')
        : '';
  const text = `${name} ${message}`;
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Reloads the page once if `error` is a stale-chunk error. Returns true when a reload was started,
 * so callers can skip rendering an error screen that would flash before the reload.
 */
export function reloadOnceForChunkError(error: unknown): boolean {
  if (typeof window === 'undefined' || !isChunkLoadError(error)) return false;
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_GUARD_KEY) ?? '0');
    if (Number.isFinite(last) && Date.now() - last < RELOAD_GUARD_MS) return false;
    window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
  } catch {
    // Storage blocked (private mode, sandboxed embed): reloading without a guard could loop.
    return false;
  }
  window.location.reload();
  return true;
}
