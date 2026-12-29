import crypto from 'node:crypto';
import { redisClient } from '@/lib/ai/redis';
import { checkGlobalAiBudget } from '@/lib/ai/cost-guard';
import { dynamoIncrBy, isDynamoAiStateConfigured } from '@/lib/ai/dynamodb-store';
import { resolveClientIp, validateAiRequestOrigin, readBoundedJsonObject, RequestBodyTooLarge } from '@/lib/ai/http-security';
import { sha256 } from '@/lib/ai/rate-limiter-service';
import {
  clearCookieHeader,
  createSignedCookie,
  extractSignedCookie,
  safeEqualToken,
} from '@/lib/ai/session-token';
import { tools } from '@/lib/catalog';
import { getToolById } from '@/lib/catalog/helpers';
import type {
  AdminAnalyticsOverview,
  DailyAnalyticsPoint,
  FeedbackSummaryItem,
  ToolComment,
  ToolPerformanceRow,
} from '@/lib/engagement/types';
import { readAnalyticsDaysRange } from '@/lib/server/handlers/analytics';
import {
  batchReadEngagementState,
  commentsKey,
  ENGAGEMENT_RECENT_COMMENTS_KEY,
  ENGAGEMENT_TOOL_INDEX_KEY,
  readEngagementCache,
  writeEngagementCache,
} from '@/lib/server/handlers/engagement';

const ADMIN_COOKIE_NAME = 'tv_admin';
const ADMIN_COOKIE_MAX_AGE = 7 * 86400;
const ENGAGEMENT_TTL_SECONDS = 5 * 365 * 86400;

const CHANNEL_LABELS: Record<string, string> = {
  google: 'Google Organic Search',
  bing: 'Bing Search',
  duckduckgo: 'DuckDuckGo Search',
  yahoo: 'Yahoo Search',
  brave: 'Brave Search',
  yandex: 'Yandex Search',
  ai_search: 'AI Assistants (ChatGPT / Perplexity / Claude)',
  social: 'Social & Community',
  referral: 'External Referrals',
  direct: 'Direct / Bookmarks',
  internal: 'Internal Navigation',
};

const localLoginAttemptMap = new Map<string, number>();

export function getAdminSecret(): string {
  const value = (process.env.ADMIN_ANALYTICS_SECRET || '').trim();
  return process.env.NODE_ENV === 'production' && !process.env.VITEST && Buffer.byteLength(value) < 32 ? '' : value;
}

function getAdminCookieSigningSecret(): string {
  const adminSecret = getAdminSecret();
  return adminSecret ? `tv-admin:${adminSecret}` : '';
}

export function isAdminAuthenticated(request: Request): boolean {
  const adminSecret = getAdminSecret();
  if (!adminSecret) return false;

  const authHeader = (request.headers.get('authorization') || '').trim();
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token && safeEqualToken(token, adminSecret)) {
      return true;
    }
  }

  const cookieId = extractSignedCookie(
    request,
    ADMIN_COOKIE_NAME,
    getAdminCookieSigningSecret(),
    /^owner_[a-zA-Z0-9_-]{8,32}$/,
  );
  return Boolean(cookieId);
}

export async function handleAdminSession(request: Request): Promise<Response> {
  const configured = Boolean(getAdminSecret());
  const authenticated = configured && isAdminAuthenticated(request);
  return Response.json(
    { ok: true, configured, authenticated },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function handleAdminLogin(request: Request): Promise<Response> {
  const originCheck = validateAiRequestOrigin(request);
  if (!originCheck.ok) {
    return Response.json({ ok: false, message: originCheck.message }, { status: originCheck.status });
  }

  const adminSecret = getAdminSecret();
  if (!adminSecret) {
    return Response.json(
      { ok: false, message: 'Admin analytics is not configured on this server (ADMIN_ANALYTICS_SECRET is missing or shorter than 32 bytes).' },
      { status: 503 },
    );
  }

  const ipHash = await sha256(resolveClientIp(request));
  const bucket15m = Math.floor(Date.now() / (15 * 60 * 1000));
  const rlKey = `admin:login_rl:${ipHash}:${bucket15m}`;
  let attempts: number;
  try {
    if (isDynamoAiStateConfigured()) {
      attempts = await dynamoIncrBy(rlKey, 1, 900);
      if (!Number.isSafeInteger(attempts) || attempts < 1) throw new Error('Rate limiter unavailable');
    } else if (redisClient.hasConfig()) {
      const count = await redisClient.incrementWithTtl(rlKey, 900);
      if (count === null) throw new Error('Rate limiter unavailable');
      attempts = count;
    } else {
      if (process.env.NODE_ENV === 'production' && !process.env.VITEST) throw new Error('Shared rate limiter unavailable');
      // Bound memory and retain live buckets; refuse new keys when full.
      for (const key of localLoginAttemptMap.keys()) {
        if (!key.endsWith(`:${bucket15m}`)) localLoginAttemptMap.delete(key);
      }
      if (!localLoginAttemptMap.has(rlKey) && localLoginAttemptMap.size >= 4096) throw new Error('Rate limiter full');
      attempts = (localLoginAttemptMap.get(rlKey) ?? 0) + 1;
      localLoginAttemptMap.set(rlKey, attempts);
    }
  } catch {
    return Response.json({ ok: false, message: 'Login temporarily unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }

  if (attempts > 10) {
    return Response.json(
      { ok: false, message: 'Too many login attempts. Please wait 15 minutes and try again.' },
      { status: 429, headers: { 'Retry-After': '900' } },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await readBoundedJsonObject(request, 16_384);
  } catch (error) {
    if (error instanceof RequestBodyTooLarge) return Response.json({ ok: false, message: 'Payload too large.' }, { status: 413 });
    return Response.json({ ok: false, message: 'Malformed JSON payload.' }, { status: 400 });
  }

  const candidate =
    typeof body.token === 'string'
      ? body.token.trim()
      : typeof body.password === 'string'
        ? body.password.trim()
        : '';

  if (!candidate || !safeEqualToken(candidate, adminSecret)) {
    return Response.json({ ok: false, message: 'Invalid admin token.' }, { status: 401 });
  }

  const session = createSignedCookie({
    cookieName: ADMIN_COOKIE_NAME,
    id: `owner_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
    path: '/api/admin',
    maxAgeSeconds: ADMIN_COOKIE_MAX_AGE,
    secretOverride: getAdminCookieSigningSecret(),
  });

  return Response.json(
    { ok: true, authenticated: true },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'Set-Cookie': session.cookieHeader,
      },
    },
  );
}

export async function handleAdminLogout(request: Request): Promise<Response> {
  const originCheck = validateAiRequestOrigin(request);
  if (!originCheck.ok) return Response.json({ ok: false, message: originCheck.message }, { status: originCheck.status, headers: { 'Cache-Control': 'no-store' } });
  return Response.json(
    { ok: true, authenticated: false },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'Set-Cookie': clearCookieHeader(ADMIN_COOKIE_NAME, '/api/admin'),
      },
    },
  );
}

export async function handleAdminOverview(request: Request): Promise<Response> {
  if (!isAdminAuthenticated(request)) {
    return Response.json({ ok: false, message: 'Admin authentication required.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const daysRaw = Number.parseInt(searchParams.get('days') || '14', 10);
  const days = Number.isFinite(daysRaw) ? Math.min(30, Math.max(1, daysRaw)) : 14;

  const [dayRecords, toolIndexRaw, recentCommentsRaw, recentFeedbackRaw, aiBudget] =
    await Promise.all([
      readAnalyticsDaysRange(days),
      readEngagementCache(ENGAGEMENT_TOOL_INDEX_KEY),
      readEngagementCache(ENGAGEMENT_RECENT_COMMENTS_KEY),
      readEngagementCache('feedback:recent_index'),
      checkGlobalAiBudget().catch(() => ({
        exceeded: false,
        spentMicroUsd: 0,
        capMicroUsd: 12_000_000,
        requestsToday: 0,
        reqCap: 8000,
        nextResetAt: new Date().toISOString(),
      })),
    ]);

  let totalPageviews = 0;
  let totalCompletions = 0;
  let totalExternalVisits = 0;
  const devices = { desktop: 0, mobile: 0, tablet: 0 };
  const channelCounts = new Map<string, number>();
  const referrerCounts = new Map<string, number>();
  const utmCounts = new Map<string, number>();
  const countryCounts = new Map<string, number>();
  const hostCounts = new Map<string, number>();
  const toolViews = new Map<string, number>();
  const toolCompletions = new Map<string, number>();

  const daily: DailyAnalyticsPoint[] = dayRecords.map(({ date, counters }) => {
    const pageviews = counters['metric__pageviews'] ?? 0;
    const completions = counters['metric__completions'] ?? 0;
    const externalVisits = counters['metric__external_visits'] ?? 0;
    const desktop = counters['dev__desktop'] ?? 0;
    const mobile = counters['dev__mobile'] ?? 0;
    const tablet = counters['dev__tablet'] ?? 0;

    totalPageviews += pageviews;
    totalCompletions += completions;
    totalExternalVisits += externalVisits;
    devices.desktop += desktop;
    devices.mobile += mobile;
    devices.tablet += tablet;

    for (const [attr, rawVal] of Object.entries(counters)) {
      const val = Math.round(rawVal);
      if (val <= 0) continue;
      if (attr.startsWith('ch__')) {
        const ch = attr.slice(4);
        channelCounts.set(ch, (channelCounts.get(ch) ?? 0) + val);
      } else if (attr.startsWith('ref__')) {
        const dom = attr.slice(5);
        referrerCounts.set(dom, (referrerCounts.get(dom) ?? 0) + val);
      } else if (attr.startsWith('utm__')) {
        const utm = attr.slice(5);
        utmCounts.set(utm, (utmCounts.get(utm) ?? 0) + val);
      } else if (attr.startsWith('cc__')) {
        const cc = attr.slice(4);
        countryCounts.set(cc, (countryCounts.get(cc) ?? 0) + val);
      } else if (attr.startsWith('host__')) {
        const host = attr.slice(6);
        hostCounts.set(host, (hostCounts.get(host) ?? 0) + val);
      } else if (attr.startsWith('tool_view__')) {
        const tid = attr.slice(11);
        toolViews.set(tid, (toolViews.get(tid) ?? 0) + val);
      } else if (attr.startsWith('tool_comp__')) {
        const tid = attr.slice(11);
        toolCompletions.set(tid, (toolCompletions.get(tid) ?? 0) + val);
      }
    }

    return {
      date,
      pageviews,
      completions,
      externalVisits,
      desktop,
      mobile,
      tablet,
    };
  });

  // Merge engaged tool IDs with tools seen in traffic
  const engagedIds = (() => {
    try {
      const parsed = toolIndexRaw ? (JSON.parse(toolIndexRaw) as unknown[]) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  })();

  const allTrackedToolIds = Array.from(
    new Set([...engagedIds, ...Array.from(toolViews.keys()), ...Array.from(toolCompletions.keys())]),
  ).slice(0, 400);

  const engagementKeys: string[] = [];
  for (const tid of allTrackedToolIds) {
    engagementKeys.push(
      `engagement:cnt:${tid}:likes`,
      `engagement:cnt:${tid}:dislikes`,
      `engagement:cnt:${tid}:star_sum`,
      `engagement:cnt:${tid}:star_count`,
      commentsKey(tid),
    );
  }

  const { values: engValues, counts: engCounts } = await batchReadEngagementState(engagementKeys);

  let totalLikes = 0;
  let totalDislikes = 0;
  let totalStarSum = 0;
  let totalStarVotes = 0;
  let totalPublishedComments = 0;

  const toolRows: ToolPerformanceRow[] = allTrackedToolIds.map((toolId) => {
    const catalogTool = getToolById(toolId);
    const likes = engCounts[`engagement:cnt:${toolId}:likes`] ?? 0;
    const dislikes = engCounts[`engagement:cnt:${toolId}:dislikes`] ?? 0;
    const starSum = engCounts[`engagement:cnt:${toolId}:star_sum`] ?? 0;
    const starCount = engCounts[`engagement:cnt:${toolId}:star_count`] ?? 0;
    const views = toolViews.get(toolId) ?? 0;
    const completions = toolCompletions.get(toolId) ?? 0;

    let commentCount = 0;
    const cRaw = engValues[commentsKey(toolId)];
    if (cRaw) {
      try {
        const list = JSON.parse(cRaw) as ToolComment[];
        if (Array.isArray(list)) {
          commentCount = list.filter((c) => c.status === 'published').length;
        }
      } catch {
        // Ignore malformed
      }
    }

    totalLikes += likes;
    totalDislikes += dislikes;
    totalStarSum += starSum;
    totalStarVotes += starCount;
    totalPublishedComments += commentCount;

    return {
      toolId,
      toolName: catalogTool?.name || toolId,
      categoryId: catalogTool?.categoryId || 'unknown',
      views,
      completions,
      completionRate: views > 0 ? Math.min(100, Math.round((completions / views) * 100)) : 0,
      likes,
      dislikes,
      starCount,
      avgRating: starCount > 0 ? Number((starSum / starCount).toFixed(2)) : 0,
      commentCount,
    };
  });

  const topTools = [...toolRows]
    .sort((a, b) => b.views - a.views || b.completions - a.completions || b.likes - a.likes)
    .slice(0, 30);

  const topRatedTools = [...toolRows]
    .filter((r) => r.likes + r.starCount > 0)
    .sort((a, b) => {
      const scoreA = a.avgRating * Math.log2(a.starCount + 2) + (a.likes - a.dislikes) * 0.6;
      const scoreB = b.avgRating * Math.log2(b.starCount + 2) + (b.likes - b.dislikes) * 0.6;
      return scoreB - scoreA;
    })
    .slice(0, 20);

  const needsAttentionTools = [...toolRows]
    .filter((r) => r.dislikes > 0 || (r.starCount > 0 && r.avgRating < 3.5))
    .sort((a, b) => b.dislikes - a.dislikes || a.avgRating - b.avgRating)
    .slice(0, 15);

  const recentComments: (ToolComment & { toolName: string })[] = (() => {
    try {
      const parsed = recentCommentsRaw ? (JSON.parse(recentCommentsRaw) as ToolComment[]) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.slice(0, 50).map((c) => ({
        ...c,
        toolName: getToolById(c.toolId)?.name || c.toolId,
      }));
    } catch {
      return [];
    }
  })();

  const recentFeedback: FeedbackSummaryItem[] = (() => {
    try {
      const parsed = recentFeedbackRaw ? (JSON.parse(recentFeedbackRaw) as FeedbackSummaryItem[]) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 25) : [];
    } catch {
      return [];
    }
  })();

  const channels = Array.from(channelCounts.entries())
    .map(([key, visits]) => ({
      key,
      label: CHANNEL_LABELS[key] || key,
      visits,
    }))
    .sort((a, b) => b.visits - a.visits);

  const referrers = Array.from(referrerCounts.entries())
    .map(([domain, visits]) => ({ domain, visits }))
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 20);

  const utmSources = Array.from(utmCounts.entries())
    .map(([source, visits]) => ({ source, visits }))
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 15);

  const countries = Array.from(countryCounts.entries())
    .map(([code, visits]) => ({ code, visits }))
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 20);

  const hosts = Array.from(hostCounts.entries())
    .map(([host, visits]) => ({ host, visits }))
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 20);

  const overview: AdminAnalyticsOverview = {
    ok: true,
    days,
    generatedAt: new Date().toISOString(),
    totals: {
      pageviews: totalPageviews,
      completions: totalCompletions,
      completionRate: totalPageviews > 0 ? Math.min(100, Math.round((totalCompletions / totalPageviews) * 100)) : 0,
      externalVisits: totalExternalVisits,
      totalLikes,
      totalDislikes,
      totalStarVotes,
      avgSiteRating: totalStarVotes > 0 ? Number((totalStarSum / totalStarVotes).toFixed(2)) : 0,
      totalComments: Math.max(totalPublishedComments, recentComments.filter((c) => c.status === 'published').length),
    },
    daily,
    channels,
    referrers,
    utmSources,
    countries,
    hosts,
    devices,
    topTools,
    topRatedTools,
    needsAttentionTools,
    recentComments,
    recentFeedback,
    aiUsage: {
      exceeded: aiBudget.exceeded,
      spentUsd: Number((aiBudget.spentMicroUsd / 1_000_000).toFixed(4)),
      capUsd: Number((aiBudget.capMicroUsd / 1_000_000).toFixed(2)),
      requestsToday: aiBudget.requestsToday,
      reqCap: aiBudget.reqCap,
      nextResetAt: aiBudget.nextResetAt,
    },
  };

  // Touch catalog import cleanly so bundler always keeps full catalog metadata available
  void tools.length;

  return Response.json(overview, { status: 200, headers: { 'Cache-Control': 'no-store' } });
}

export async function handleAdminModerateComment(request: Request): Promise<Response> {
  const originCheck = validateAiRequestOrigin(request);
  if (!originCheck.ok) {
    return Response.json({ ok: false, message: originCheck.message }, { status: originCheck.status });
  }
  if (!isAdminAuthenticated(request)) {
    return Response.json({ ok: false, message: 'Admin authentication required.' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await readBoundedJsonObject(request, 16_384);
  } catch (error) {
    if (error instanceof RequestBodyTooLarge) return Response.json({ ok: false, message: 'Payload too large.' }, { status: 413 });
    return Response.json({ ok: false, message: 'Malformed JSON payload.' }, { status: 400 });
  }

  const toolId = typeof body.toolId === 'string' ? body.toolId.trim() : '';
  const commentId = typeof body.commentId === 'string' ? body.commentId.trim() : '';
  const action =
    body.action === 'hide' || body.action === 'publish' || body.action === 'delete'
      ? body.action
      : null;

  if (!toolId || !commentId || !action) {
    return Response.json(
      { ok: false, message: 'toolId, commentId, and valid action (hide|publish|delete) are required.' },
      { status: 400 },
    );
  }

  const updateList = (raw: string | null): ToolComment[] => {
    if (!raw) return [];
    let list: ToolComment[];
    try {
      list = JSON.parse(raw) as ToolComment[];
      if (!Array.isArray(list)) return [];
    } catch {
      return [];
    }
    if (action === 'delete') {
      return list.filter((c) => c.id !== commentId);
    }
    return list.map((c) =>
      c.id === commentId ? { ...c, status: action === 'hide' ? 'hidden' : 'published' } : c,
    );
  };

  const [toolRaw, globalRaw] = await Promise.all([
    readEngagementCache(commentsKey(toolId)),
    readEngagementCache(ENGAGEMENT_RECENT_COMMENTS_KEY),
  ]);

  const nextTool = updateList(toolRaw);
  const nextGlobal = updateList(globalRaw);

  await Promise.all([
    writeEngagementCache(commentsKey(toolId), JSON.stringify(nextTool), ENGAGEMENT_TTL_SECONDS),
    writeEngagementCache(ENGAGEMENT_RECENT_COMMENTS_KEY, JSON.stringify(nextGlobal), ENGAGEMENT_TTL_SECONDS),
  ]);

  return Response.json({ ok: true, action, commentId }, { status: 200 });
}
