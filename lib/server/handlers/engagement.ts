import crypto from 'node:crypto';
import { getToolById } from '@/lib/catalog/helpers';
import {
  dynamoAdjustBy,
  dynamoBatchGetItems,
  dynamoGetCache,
  dynamoIncrBy,
  dynamoSetCache,
  isDynamoAiStateConfigured,
} from '@/lib/ai/dynamodb-store';
import { readBoundedJsonObject, RequestBodyTooLarge, resolveClientIp, validateAiRequestOrigin } from '@/lib/ai/http-security';
import { sha256 } from '@/lib/ai/rate-limiter-service';
import { createSignedCookie, extractSignedCookie, hasSessionSigningSecret } from '@/lib/ai/session-token';
import type { ToolComment, ToolEngagementSummary, VoteReaction } from '@/lib/engagement/types';

const VOTER_COOKIE_NAME = 'tv_vid';
const VOTER_COOKIE_MAX_AGE = 365 * 86400;
const ENGAGEMENT_TTL_SECONDS = 5 * 365 * 86400;
const VOTE_TTL_SECONDS = 365 * 86400;
const MAX_COMMENTS_PER_TOOL = 50;
/** Unapproved comments may not push approved ones out of the list. */
const MAX_PENDING_PER_TOOL = 20;
const MAX_PUBLIC_COMMENTS_RETURNED = 25;
const MAX_GLOBAL_RECENT_COMMENTS = 100;
const MAX_ENGAGEMENT_TOOL_INDEX = 500;

export const ENGAGEMENT_TOOL_INDEX_KEY = 'engagement:tool_index';
export const ENGAGEMENT_RECENT_COMMENTS_KEY = 'engagement:recent_comments';

interface StoredVoteState {
  reaction: VoteReaction;
  stars: number | null;
  updatedAt: string;
}

const localCacheStore = new Map<string, string>();
const localCounterStore = new Map<string, number>();

export function resetEngagementLocalStateForTests(): void {
  localCacheStore.clear();
  localCounterStore.clear();
}

export async function readEngagementCache(key: string): Promise<string | null> {
  if (isDynamoAiStateConfigured()) {
    return dynamoGetCache(key);
  }
  return localCacheStore.get(key) ?? null;
}

export async function writeEngagementCache(
  key: string,
  value: string,
  ttlSeconds: number,
): Promise<boolean> {
  if (isDynamoAiStateConfigured()) {
    return dynamoSetCache(key, value, ttlSeconds);
  }
  localCacheStore.set(key, value);
  return true;
}

async function adjustCounter(key: string, delta: number, ttlSeconds: number): Promise<number> {
  if (delta === 0) {
    return readCounter(key);
  }
  if (isDynamoAiStateConfigured()) {
    return dynamoAdjustBy(key, delta, ttlSeconds);
  }
  const current = localCounterStore.get(key) ?? 0;
  const next = Math.max(0, current + Math.round(delta));
  localCounterStore.set(key, next);
  return next;
}

export async function incrRateLimit(key: string, ttlSeconds: number): Promise<number> {
  if (isDynamoAiStateConfigured()) {
    return dynamoIncrBy(key, 1, ttlSeconds);
  }
  const next = (localCounterStore.get(key) ?? 0) + 1;
  localCounterStore.set(key, next);
  return next;
}

async function readCounter(key: string): Promise<number> {
  if (isDynamoAiStateConfigured()) {
    const map = await dynamoBatchGetItems([key]);
    return map[key]?.reqCount ?? 0;
  }
  return localCounterStore.get(key) ?? 0;
}

export async function batchReadEngagementState(keys: string[]): Promise<{
  values: Record<string, string>;
  counts: Record<string, number>;
}> {
  const values: Record<string, string> = {};
  const counts: Record<string, number> = {};
  if (keys.length === 0) return { values, counts };

  if (isDynamoAiStateConfigured()) {
    const map = await dynamoBatchGetItems(keys);
    for (const [pk, entry] of Object.entries(map)) {
      if (typeof entry.value === 'string') values[pk] = entry.value;
      if (typeof entry.reqCount === 'number') counts[pk] = entry.reqCount;
    }
    return { values, counts };
  }

  for (const key of keys) {
    const v = localCacheStore.get(key);
    if (v !== undefined) values[key] = v;
    const c = localCounterStore.get(key);
    if (c !== undefined) counts[key] = c;
  }
  return { values, counts };
}

function likesKey(toolId: string): string {
  return `engagement:cnt:${toolId}:likes`;
}
function dislikesKey(toolId: string): string {
  return `engagement:cnt:${toolId}:dislikes`;
}
function starSumKey(toolId: string): string {
  return `engagement:cnt:${toolId}:star_sum`;
}
function starCountKey(toolId: string): string {
  return `engagement:cnt:${toolId}:star_count`;
}
export function commentsKey(toolId: string): string {
  return `engagement:comments:${toolId}`;
}

function validateCatalogToolId(rawToolId: unknown): string | null {
  if (typeof rawToolId !== 'string') return null;
  const trimmed = rawToolId.trim();
  if (!trimmed || trimmed.length > 96 || !/^[a-z0-9-]+$/.test(trimmed)) {
    return null;
  }
  const tool = getToolById(trimmed);
  return tool ? tool.id : null;
}

function parseStoredComments(raw: string | undefined | null): ToolComment[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ToolComment[]) : [];
  } catch {
    return [];
  }
}

export function sanitizeCommentText(raw: string, maxLen: number): string {
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLen);
}

function containsDisallowedSpam(text: string): string | null {
  if (/(https?:\/\/|www\.)/i.test(text)) {
    return 'Links are not permitted in tool comments.';
  }
  if (/(.)\1{20,}/.test(text)) {
    return 'Comment contains excessive repeated characters.';
  }
  return null;
}

export async function registerEngagedToolId(toolId: string): Promise<void> {
  try {
    const raw = await readEngagementCache(ENGAGEMENT_TOOL_INDEX_KEY);
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    const set = Array.isArray(list) ? new Set(list) : new Set<string>();
    if (set.has(toolId)) return;
    const next = [toolId, ...Array.from(set)].slice(0, MAX_ENGAGEMENT_TOOL_INDEX);
    await writeEngagementCache(ENGAGEMENT_TOOL_INDEX_KEY, JSON.stringify(next), ENGAGEMENT_TTL_SECONDS);
  } catch {
    // Non-fatal
  }
}

async function fetchToolSummary(
  toolId: string,
  voterHash: string | null,
): Promise<ToolEngagementSummary> {
  const voteKey = voterHash ? `engagement:vote:${toolId}:${voterHash}` : null;
  const keys = [
    likesKey(toolId),
    dislikesKey(toolId),
    starSumKey(toolId),
    starCountKey(toolId),
    commentsKey(toolId),
    ...(voteKey ? [voteKey] : []),
  ];

  const { values, counts } = await batchReadEngagementState(keys);
  const likes = counts[likesKey(toolId)] ?? 0;
  const dislikes = counts[dislikesKey(toolId)] ?? 0;
  const starSum = counts[starSumKey(toolId)] ?? 0;
  const starCount = counts[starCountKey(toolId)] ?? 0;
  const avgRating = starCount > 0 ? Number((starSum / starCount).toFixed(2)) : 0;

  const allComments = parseStoredComments(values[commentsKey(toolId)]);
  const publishedComments = allComments.filter((c) => c.status === 'published');

  let viewerVote: { reaction: VoteReaction; stars: number | null } = {
    reaction: null,
    stars: null,
  };
  if (voteKey && values[voteKey]) {
    try {
      const parsedVote = JSON.parse(values[voteKey]) as StoredVoteState;
      viewerVote = {
        reaction:
          parsedVote.reaction === 'like' || parsedVote.reaction === 'dislike'
            ? parsedVote.reaction
            : null,
        stars:
          typeof parsedVote.stars === 'number' && parsedVote.stars >= 1 && parsedVote.stars <= 5
            ? parsedVote.stars
            : null,
      };
    } catch {
      // Ignore malformed vote state
    }
  }

  return {
    toolId,
    likes,
    dislikes,
    starSum,
    starCount,
    avgRating,
    totalComments: publishedComments.length,
    comments: publishedComments.slice(0, MAX_PUBLIC_COMMENTS_RETURNED).map((c) => ({
      id: c.id,
      toolId: c.toolId,
      author: c.author,
      body: c.body,
      createdAt: c.createdAt,
    })),
    viewerVote,
  };
}

export async function handleEngagementGet(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const toolId = validateCatalogToolId(searchParams.get('toolId'));
  if (!toolId) {
    return Response.json({ ok: false, message: 'Valid toolId query parameter is required.' }, { status: 400 });
  }

  const existingVisitorId = extractSignedCookie(
    request,
    VOTER_COOKIE_NAME,
    undefined,
    /^[a-zA-Z0-9_-]{12,64}$/,
  );
  const voterHash = existingVisitorId ? await sha256(`vid:${existingVisitorId}`) : null;
  const summary = await fetchToolSummary(toolId, voterHash);

  return Response.json(
    { ok: true, summary },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}

export async function handleEngagementVote(request: Request): Promise<Response> {
  if (!hasSessionSigningSecret()) return Response.json({ ok: false, message: 'Voting temporarily unavailable.' }, { status: 503 });
  const originCheck = validateAiRequestOrigin(request);
  if (!originCheck.ok) {
    return Response.json({ ok: false, message: originCheck.message }, { status: originCheck.status });
  }

  let body: Record<string, unknown>;
  try {
    body = await readBoundedJsonObject(request, 16_384);
  } catch (err) {
    if (err instanceof RequestBodyTooLarge) {
      return Response.json({ ok: false, message: 'Payload too large.' }, { status: 413 });
    }
    return Response.json({ ok: false, message: 'Malformed JSON payload.' }, { status: 400 });
  }

  const toolId = validateCatalogToolId(body.toolId);
  if (!toolId) {
    return Response.json({ ok: false, message: 'Invalid tool identifier.' }, { status: 400 });
  }

  const hasReactionField = Object.prototype.hasOwnProperty.call(body, 'reaction');
  const hasStarsField = Object.prototype.hasOwnProperty.call(body, 'stars');
  if (!hasReactionField && !hasStarsField) {
    return Response.json({ ok: false, message: 'Specify reaction or stars to record a vote.' }, { status: 400 });
  }

  let nextReactionInput: VoteReaction | undefined;
  if (hasReactionField) {
    if (body.reaction === 'like' || body.reaction === 'dislike' || body.reaction === null) {
      nextReactionInput = body.reaction;
    } else {
      return Response.json({ ok: false, message: 'Invalid reaction value.' }, { status: 400 });
    }
  }

  let nextStarsInput: number | null | undefined;
  if (hasStarsField) {
    if (body.stars === null) {
      nextStarsInput = null;
    } else if (
      typeof body.stars === 'number' &&
      Number.isInteger(body.stars) &&
      body.stars >= 1 &&
      body.stars <= 5
    ) {
      nextStarsInput = body.stars;
    } else {
      return Response.json({ ok: false, message: 'Star rating must be an integer from 1 to 5.' }, { status: 400 });
    }
  }

  const ipHash = await sha256(resolveClientIp(request));
  const dayBucket = new Date().toISOString().slice(0, 10);
  const ipVotesToday = await incrRateLimit(`engagement:ipday:${ipHash}:${dayBucket}`, 86400);
  if (ipVotesToday > 150) {
    return Response.json({ ok: false, message: 'Daily vote limit reached. Try again tomorrow.' }, { status: 429 });
  }

  let visitorId = extractSignedCookie(
    request,
    VOTER_COOKIE_NAME,
    undefined,
    /^[a-zA-Z0-9_-]{12,64}$/,
  );
  let setCookieHeader: string | null = null;

  if (!visitorId) {
    const nocookieCount = await incrRateLimit(
      `engagement:nocookie:${toolId}:${ipHash}:${dayBucket}`,
      86400,
    );
    if (nocookieCount > 3) {
      return Response.json(
        { ok: false, message: 'Please enable cookies to update your rating on this tool.' },
        { status: 429 },
      );
    }
    const created = createSignedCookie({
      cookieName: VOTER_COOKIE_NAME,
      path: '/api/engagement',
      maxAgeSeconds: VOTER_COOKIE_MAX_AGE,
    });
    visitorId = created.id;
    setCookieHeader = created.cookieHeader;
  }

  const voterHash = await sha256(`vid:${visitorId}`);
  const voteRecordKey = `engagement:vote:${toolId}:${voterHash}`;
  const prevRaw = await readEngagementCache(voteRecordKey);
  let prevState: StoredVoteState = { reaction: null, stars: null, updatedAt: '' };
  if (prevRaw) {
    try {
      const parsed = JSON.parse(prevRaw) as StoredVoteState;
      prevState = {
        reaction:
          parsed.reaction === 'like' || parsed.reaction === 'dislike' ? parsed.reaction : null,
        stars:
          typeof parsed.stars === 'number' && parsed.stars >= 1 && parsed.stars <= 5
            ? parsed.stars
            : null,
        updatedAt: parsed.updatedAt || '',
      };
    } catch {
      // Treat corrupted vote state as fresh
    }
  }

  const finalReaction = nextReactionInput !== undefined ? nextReactionInput : prevState.reaction;
  const finalStars = nextStarsInput !== undefined ? nextStarsInput : prevState.stars;

  const likeDelta = (finalReaction === 'like' ? 1 : 0) - (prevState.reaction === 'like' ? 1 : 0);
  const dislikeDelta =
    (finalReaction === 'dislike' ? 1 : 0) - (prevState.reaction === 'dislike' ? 1 : 0);
  const starSumDelta = (finalStars ?? 0) - (prevState.stars ?? 0);
  const starCountDelta = (finalStars !== null ? 1 : 0) - (prevState.stars !== null ? 1 : 0);

  await Promise.all([
    adjustCounter(likesKey(toolId), likeDelta, ENGAGEMENT_TTL_SECONDS),
    adjustCounter(dislikesKey(toolId), dislikeDelta, ENGAGEMENT_TTL_SECONDS),
    adjustCounter(starSumKey(toolId), starSumDelta, ENGAGEMENT_TTL_SECONDS),
    adjustCounter(starCountKey(toolId), starCountDelta, ENGAGEMENT_TTL_SECONDS),
    writeEngagementCache(
      voteRecordKey,
      JSON.stringify({
        reaction: finalReaction,
        stars: finalStars,
        updatedAt: new Date().toISOString(),
      } satisfies StoredVoteState),
      VOTE_TTL_SECONDS,
    ),
    registerEngagedToolId(toolId),
  ]);

  const summary = await fetchToolSummary(toolId, voterHash);
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  if (setCookieHeader) {
    headers.set('Set-Cookie', setCookieHeader);
  }

  return Response.json({ ok: true, summary }, { status: 200, headers });
}

export async function handleEngagementComment(request: Request): Promise<Response> {
  const originCheck = validateAiRequestOrigin(request);
  if (!originCheck.ok) {
    return Response.json({ ok: false, message: originCheck.message }, { status: originCheck.status });
  }

  let body: Record<string, unknown>;
  try {
    body = await readBoundedJsonObject(request, 16_384);
  } catch (err) {
    if (err instanceof RequestBodyTooLarge) {
      return Response.json({ ok: false, message: 'Payload too large.' }, { status: 413 });
    }
    return Response.json({ ok: false, message: 'Malformed JSON payload.' }, { status: 400 });
  }

  const toolId = validateCatalogToolId(body.toolId);
  if (!toolId) {
    return Response.json({ ok: false, message: 'Invalid tool identifier.' }, { status: 400 });
  }

  const rawText = typeof body.body === 'string' ? body.body : '';
  const cleanBody = sanitizeCommentText(rawText, 500);
  if (cleanBody.length < 3) {
    return Response.json(
      { ok: false, message: 'Please enter a comment of at least 3 characters.' },
      { status: 400 },
    );
  }

  const spamReason = containsDisallowedSpam(cleanBody);
  if (spamReason) {
    return Response.json({ ok: false, message: spamReason }, { status: 400 });
  }

  const rawAuthor = typeof body.author === 'string' ? sanitizeCommentText(body.author, 40) : '';
  const cleanAuthor = rawAuthor.length >= 2 && !/(https?:\/\/|www\.)/i.test(rawAuthor) ? rawAuthor : 'Anonymous';

  const ipHash = await sha256(resolveClientIp(request));
  const hourBucket = new Date().toISOString().slice(0, 13);
  const minBucket = new Date().toISOString().slice(0, 16);

  const [hourlyCount, perToolMinCount] = await Promise.all([
    incrRateLimit(`engagement:cmt_hr:${ipHash}:${hourBucket}`, 3600),
    incrRateLimit(`engagement:cmt_min:${toolId}:${ipHash}:${minBucket}`, 120),
  ]);
  if (hourlyCount > 5 || perToolMinCount > 2) {
    return Response.json(
      { ok: false, message: 'Too many comments submitted recently. Please try again later.' },
      { status: 429, headers: { 'Retry-After': '300' } },
    );
  }

  const newComment: ToolComment = {
    id: `cmt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    toolId,
    author: cleanAuthor,
    body: cleanBody,
    createdAt: new Date().toISOString(),
    status: 'pending',
  };

  const [existingToolRaw, existingGlobalRaw] = await Promise.all([
    readEngagementCache(commentsKey(toolId)),
    readEngagementCache(ENGAGEMENT_RECENT_COMMENTS_KEY),
  ]);

  const storedToolComments = parseStoredComments(existingToolRaw);
  const nextToolComments = [
    newComment,
    ...storedToolComments.filter((c) => c.status === 'pending').slice(0, MAX_PENDING_PER_TOOL - 1),
    ...storedToolComments.filter((c) => c.status !== 'pending').slice(0, MAX_COMMENTS_PER_TOOL),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const nextGlobalComments = [newComment, ...parseStoredComments(existingGlobalRaw)].slice(
    0,
    MAX_GLOBAL_RECENT_COMMENTS,
  );

  await Promise.all([
    writeEngagementCache(
      commentsKey(toolId),
      JSON.stringify(nextToolComments),
      ENGAGEMENT_TTL_SECONDS,
    ),
    writeEngagementCache(
      ENGAGEMENT_RECENT_COMMENTS_KEY,
      JSON.stringify(nextGlobalComments),
      ENGAGEMENT_TTL_SECONDS,
    ),
    registerEngagedToolId(toolId),
  ]);

  const existingVisitorId = extractSignedCookie(
    request,
    VOTER_COOKIE_NAME,
    undefined,
    /^[a-zA-Z0-9_-]{12,64}$/,
  );
  const voterHash = existingVisitorId ? await sha256(`vid:${existingVisitorId}`) : null;
  const summary = await fetchToolSummary(toolId, voterHash);

  return Response.json(
    {
      ok: true,
      comment: {
        id: newComment.id,
        toolId: newComment.toolId,
        author: newComment.author,
        body: newComment.body,
        createdAt: newComment.createdAt,
      },
      summary,
    },
    { status: 201 },
  );
}
