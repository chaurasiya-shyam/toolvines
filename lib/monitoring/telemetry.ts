import { readConsent } from '@/lib/consent';
import { endpointForUrl, validateOutageEvent } from './telemetry-policy';

const lastReported = new Map<string, number>();

/** Optional aggregate outage signal; existing callers may pass details, but no
 * tool identifier, raw URL, query, message, or content crosses the boundary. */
export async function reportApiError(
  _toolId: string,
  _errorType: string,
  message: string,
  url: string,
  statusCode?: number
): Promise<void> {
  if (typeof window === 'undefined' || !readConsent()?.analytics || /abort|cancell?ed/i.test(message)) return;
  const endpoint = endpointForUrl(url, window.location.origin);
  const payload = validateOutageEvent(statusCode === undefined
    ? { endpoint, kind: 'network' }
    : { endpoint, kind: 'http', status: statusCode });
  if (!payload) return;
  // One report per coarse endpoint/kind/status per minute per document.
  const key = JSON.stringify(payload);
  const now = Date.now();
  if (now - (lastReported.get(key) ?? -Infinity) < 60_000) return;
  for (const [k, seen] of lastReported) if (now - seen >= 60_000) lastReported.delete(k);
  if (lastReported.size >= 120) return;
  lastReported.set(key, now);
  try {
    await fetch('/api/telemetry/error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: key,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
  } catch { /* optional telemetry cannot affect user tasks */ }
}
