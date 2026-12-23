import { getToolById } from '@/lib/catalog/helpers';
import {
  dynamoBatchGetItems,
  dynamoIncrBy,
  dynamoIncrCounters,
  isDynamoAiStateConfigured,
} from '@/lib/ai/dynamodb-store';
import { isAllowedAiHost, resolveClientIp, validateAiRequestOrigin } from '@/lib/ai/http-security';
import { sha256 } from '@/lib/ai/rate-limiter-service';

const ANALYTICS_TTL_SECONDS = 90 * 86400;
const BOT_UA_REGEX =
  /bot|crawler|spider|slurp|mediapartners|adsbot|bingpreview|headless|lighthouse|pagespeed|curl|wget|python-requests/i;

const localAnalyticsDays = new Map<string, Record<string, number>>();
const localAnalyticsRl = new Map<string, number>();

export function resetAnalyticsLocalStateForTests(): void {
  localAnalyticsDays.clear();
  localAnalyticsRl.clear();
}

export function analyticsDayKey(dateStr: string): string {
  return `analytics:day:${dateStr}`;
}

function getUtcDateStr(offsetDays = 0): string {
  const dt = new Date(Date.now() - offsetDays * 86400 * 1000);
  return dt.toISOString().slice(0, 10);
}

function sanitizeSlugToken(raw: string, maxLen = 40): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, maxLen);
}

export function classifyReferrerSource(rawReferrer: string | undefined): {
  channel: string;
  referrerDomain: string | null;
} {
  if (!rawReferrer || !rawReferrer.trim()) {
    return { channel: 'direct', referrerDomain: null };
  }

  let parsedHost = '';
  try {
    const url = new URL(rawReferrer);
    parsedHost = url.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return { channel: 'direct', referrerDomain: null };
  }

  if (!parsedHost || !/^[a-z0-9.-]{2,48}$/.test(parsedHost)) {
    return { channel: 'direct', referrerDomain: null };
  }

  if (parsedHost === 'toolvines.com' || parsedHost.endsWith('.toolvines.com')) {
    return { channel: 'internal', referrerDomain: null };
  }

  if (/^(?:www\.)?(?:google\.[a-z.]+|lens\.google\.com)$/.test(parsedHost)) {
    return { channel: 'google', referrerDomain: parsedHost };
  }
  if (parsedHost === 'bing.com' || parsedHost.endsWith('.bing.com')) {
    return { channel: 'bing', referrerDomain: 'bing.com' };
  }
  if (parsedHost === 'duckduckgo.com' || parsedHost.endsWith('.duckduckgo.com')) {
    return { channel: 'duckduckgo', referrerDomain: 'duckduckgo.com' };
  }
  if (parsedHost === 'yahoo.com' || parsedHost.endsWith('.yahoo.com')) {
    return { channel: 'yahoo', referrerDomain: 'yahoo.com' };
  }
  if (parsedHost === 'search.brave.com' || parsedHost.startsWith('yandex.')) {
    return { channel: parsedHost.startsWith('yandex.') ? 'yandex' : 'brave', referrerDomain: parsedHost };
  }
  if (
    parsedHost === 'chatgpt.com' ||
    parsedHost === 'chat.openai.com' ||
    parsedHost === 'perplexity.ai' ||
    parsedHost === 'claude.ai' ||
    parsedHost === 'gemini.google.com' ||
    parsedHost === 'copilot.microsoft.com'
  ) {
    return { channel: 'ai_search', referrerDomain: parsedHost };
  }
  if (
    [
      'reddit.com',
      'old.reddit.com',
      'redd.it',
      't.co',
      'x.com',
      'twitter.com',
      'linkedin.com',
      'lnkd.in',
      'youtube.com',
      'm.youtube.com',
      'youtu.be',
      'facebook.com',
      'l.facebook.com',
      'm.facebook.com',
      'instagram.com',
      'news.ycombinator.com',
      'github.com',
      'dev.to',
      'pinterest.com',
      'medium.com',
    ].includes(parsedHost)
  ) {
    return { channel: 'social', referrerDomain: parsedHost };
  }

  return { channel: 'referral', referrerDomain: parsedHost };
}

function normalizeCountryCode(request: Request, countryHint: unknown): string {
  const cfCountry = (request.headers.get('cloudfront-viewer-country') || '').trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(cfCountry)) return cfCountry;

  const vercelCountry = (request.headers.get('x-vercel-ip-country') || '').trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(vercelCountry)) return vercelCountry;

  if (typeof countryHint === 'string') {
    const clean = countryHint.trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(clean)) return clean;
  }

  return 'XX';
}

function resolveAnalyticsHost(request: Request, rawHost: unknown): string {
  const candidates: string[] = [];
  if (typeof rawHost === 'string' && rawHost.trim()) candidates.push(rawHost.trim());
  const origin = request.headers.get('origin');
  if (origin) {
    try {
      candidates.push(new URL(origin).hostname);
    } catch {
      // Ignore
    }
  }
  for (const candidate of candidates) {
    const clean = candidate.toLowerCase().split(':')[0] || '';
    if (/^[a-z0-9.-]{3,48}$/.test(clean) && isAllowedAiHost(clean)) {
      return clean;
    }
  }
  return 'toolvines.com';
}

function normalizePageBucket(rawPath: string): string {
  const clean = (rawPath || '/').split('?')[0]?.split('#')[0] || '/';
  if (clean === '/') return 'home';
  if (clean === '/tools') return 'tools_index';
  if (clean === '/categories') return 'categories_index';
  if (clean === '/blog') return 'blog_index';

  if (clean.startsWith('/categories/')) {
    const slug = sanitizeSlugToken(clean.slice('/categories/'.length), 40);
    return slug ? `cat_${slug}` : 'categories_index';
  }
  if (clean.startsWith('/blog/')) {
    const slug = sanitizeSlugToken(clean.slice('/blog/'.length), 44);
    return slug ? `blog_${slug}` : 'blog_index';
  }
  if (clean.startsWith('/tools/')) {
    const maybeId = clean.slice('/tools/'.length).split('/')[0] || '';
    const tool = getToolById(maybeId);
    return tool ? `tool_${tool.id}` : 'other';
  }
  return 'other';
}

async function recordMetrics(dateKey: string, increments: Record<string, number>): Promise<void> {
  if (isDynamoAiStateConfigured()) {
    await dynamoIncrCounters(dateKey, increments, ANALYTICS_TTL_SECONDS);
    return;
  }

  const bucket = localAnalyticsDays.get(dateKey) ?? {};
  for (const [attr, val] of Object.entries(increments)) {
    if (!Number.isFinite(val) || Math.round(val) <= 0) continue;
    bucket[attr] = (bucket[attr] ?? 0) + Math.round(val);
  }
  localAnalyticsDays.set(dateKey, bucket);
}

export async function readAnalyticsDaysRange(days: number): Promise<
  { date: string; counters: Record<string, number> }[]
> {
  const safeDays = Math.min(30, Math.max(1, Math.round(days)));
  const dates: string[] = [];
  for (let i = safeDays - 1; i >= 0; i--) {
    dates.push(getUtcDateStr(i));
  }
  const keys = dates.map((d) => analyticsDayKey(d));

  if (isDynamoAiStateConfigured()) {
    const batch = await dynamoBatchGetItems(keys);
    return dates.map((date) => ({
      date,
      counters: batch[analyticsDayKey(date)]?.numericAttributes ?? {},
    }));
  }

  return dates.map((date) => ({
    date,
    counters: { ...(localAnalyticsDays.get(analyticsDayKey(date)) ?? {}) },
  }));
}

export async function handleAnalyticsCollect(request: Request): Promise<Response> {
  const originCheck = validateAiRequestOrigin(request);
  if (!originCheck.ok) {
    return Response.json({ ok: false, message: originCheck.message }, { status: originCheck.status });
  }

  const ua = request.headers.get('user-agent') || '';
  if (BOT_UA_REGEX.test(ua)) {
    return Response.json({ ok: true, ignored: 'bot' }, { status: 200 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, message: 'Malformed JSON payload.' }, { status: 400 });
  }

  const eventType =
    body.type === 'tool_completed' || body.type === 'pageview' ? body.type : null;
  if (!eventType) {
    return Response.json({ ok: false, message: 'Unsupported analytics event type.' }, { status: 400 });
  }

  const path = typeof body.path === 'string' ? body.path : '/';
  if (path.startsWith('/admin')) {
    return Response.json({ ok: true, ignored: 'admin' }, { status: 200 });
  }

  const ipHash = await sha256(resolveClientIp(request));
  const minBucket = new Date().toISOString().slice(0, 16);
  const rlKey = `analytics:rl:${ipHash}:${minBucket}`;
  const reqCount = isDynamoAiStateConfigured()
    ? await dynamoIncrBy(rlKey, 1, 120).catch(() => 0)
    : (() => {
        const next = (localAnalyticsRl.get(rlKey) ?? 0) + 1;
        localAnalyticsRl.set(rlKey, next);
        return next;
      })();

  if (reqCount > 120) {
    return Response.json({ ok: true, ignored: 'rate_limited' }, { status: 200 });
  }

  const rawToolId = typeof body.toolId === 'string' ? body.toolId.trim() : '';
  const validTool = rawToolId && /^[a-z0-9-]{1,80}$/.test(rawToolId) ? getToolById(rawToolId) : null;
  const dateStr = getUtcDateStr(0);
  const dateKey = analyticsDayKey(dateStr);

  const increments: Record<string, number> = {};

  if (eventType === 'pageview') {
    increments['metric__pageviews'] = 1;

    const device =
      body.device === 'mobile' || body.device === 'tablet' || body.device === 'desktop'
        ? body.device
        : 'desktop';
    increments[`dev__${device}`] = 1;

    const cc = normalizeCountryCode(request, body.countryHint);
    increments[`cc__${cc}`] = 1;

    const host = resolveAnalyticsHost(request, body.host);
    increments[`host__${host}`] = 1;

    const pageBucket = normalizePageBucket(path);
    increments[`page__${pageBucket}`] = 1;

    if (validTool) {
      increments[`tool_view__${validTool.id}`] = 1;
    }

    const rawReferrer = typeof body.referrer === 'string' ? body.referrer : undefined;
    const { channel, referrerDomain } = classifyReferrerSource(rawReferrer);
    increments[`ch__${channel}`] = 1;
    if (channel !== 'internal' && channel !== 'direct') {
      increments['metric__external_visits'] = 1;
    }
    if (referrerDomain && /^[a-z0-9.-]{2,48}$/.test(referrerDomain)) {
      increments[`ref__${referrerDomain}`] = 1;
    }

    if (typeof body.utmSource === 'string') {
      const utm = sanitizeSlugToken(body.utmSource, 32);
      if (utm.length >= 2) {
        increments[`utm__${utm}`] = 1;
      }
    }
  } else if (eventType === 'tool_completed') {
    increments['metric__completions'] = 1;
    if (validTool) {
      increments[`tool_comp__${validTool.id}`] = 1;
    }
  }

  await recordMetrics(dateKey, increments);

  return Response.json({ ok: true }, { status: 200 });
}
