import { redisClient } from './redis';
import {
  dynamoGetRateLimitCount,
  dynamoIncrBy,
  isDynamoAiStateConfigured,
} from './dynamodb-store';
import { RateLimitResult, logStructured } from './types';

// Local memory cache fallback if Redis is down or not configured
const memoryCache = new Map<string, { count: number; resetTime: number }>();

export const AI_DAILY_LIMIT = 20;

export function getDailyLimit(): number {
  const configured = Number(
    process.env.AI_DAILY_USER_LIMIT || process.env.AI_DAILY_LIMIT || AI_DAILY_LIMIT,
  );
  return Number.isFinite(configured) && configured > 0 ? Math.round(configured) : AI_DAILY_LIMIT;
}

export function resetRateLimitMemoryForTests(): void {
  memoryCache.clear();
}

/**
 * Generates a SHA-256 hash of a string (such as an IP address).
 */
export async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function getSecondsUntilMidnight(): number {
  const now = new Date();
  const nextMidnight = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0, 0),
  );
  return Math.max(60, Math.ceil((nextMidnight.getTime() - now.getTime()) / 1000));
}

async function incrKey(
  key: string,
  delta: number,
  ttlSeconds: number,
  hashedId: string,
): Promise<{ count: number; resetTimestamp: number }> {
  const resetTimestamp = Date.now() + ttlSeconds * 1000;
  const safeDelta = Math.max(1, Math.round(delta));

  if (isDynamoAiStateConfigured()) {
    try {
      const count = await dynamoIncrBy(key, safeDelta, ttlSeconds);
      if (count > 0) return { count, resetTimestamp };
    } catch (err: unknown) {
      logStructured({
        timestamp: new Date().toISOString(),
        level: 'WARN',
        event: 'dynamodb_rate_limit_failed',
        error: err instanceof Error ? err.message : String(err),
        ip: hashedId,
      });
    }
  }

  try {
    if (safeDelta === 1) {
      const count = await redisClient.incr(key);
      if (count > 0) {
        if (count === 1) await redisClient.expire(key, ttlSeconds);
        return { count, resetTimestamp };
      }
    } else {
      const currentRaw = await redisClient.get(key);
      const nextCount = (Number.parseInt(currentRaw || '0', 10) || 0) + safeDelta;
      await redisClient.set(key, String(nextCount), ttlSeconds);
      return { count: nextCount, resetTimestamp };
    }
  } catch (err: unknown) {
    logStructured({
      timestamp: new Date().toISOString(),
      level: 'WARN',
      event: 'redis_rate_limit_failed',
      error: err instanceof Error ? err.message : String(err),
      ip: hashedId,
    });
  }

  const record = memoryCache.get(key);
  if (!record || Date.now() > record.resetTime) {
    memoryCache.set(key, { count: safeDelta, resetTime: resetTimestamp });
    return { count: safeDelta, resetTimestamp };
  }
  record.count += safeDelta;
  return { count: record.count, resetTimestamp: record.resetTime };
}

async function readKeyCount(key: string): Promise<{ count: number; resetTime?: number } | null> {
  if (isDynamoAiStateConfigured()) {
    try {
      const count = await dynamoGetRateLimitCount(key);
      if (count !== null) return { count };
    } catch {
      // fall through
    }
  }

  try {
    const raw = await redisClient.get(key);
    if (raw !== null) {
      return { count: Math.max(0, Number.parseInt(raw, 10) || 0) };
    }
  } catch {
    // fall through
  }

  const record = memoryCache.get(key);
  if (!record || Date.now() > record.resetTime) return null;
  return { count: record.count, resetTime: record.resetTime };
}

/**
 * Checks and increments daily AI quota for a given IP (or weighted credits).
 */
export async function checkAiRateLimit(ip: string, costWeight = 1): Promise<RateLimitResult> {
  const limit = getDailyLimit();
  const hashedIp = await sha256(ip);
  const dateStr = new Date().toISOString().split('T')[0];
  const key = `rate_limit:${hashedIp}:${dateStr}`;
  const ttlSeconds = getSecondsUntilMidnight();

  const { count, resetTimestamp } = await incrKey(key, costWeight, ttlSeconds, hashedIp);
  return {
    allowed: count <= limit,
    limit,
    remaining: Math.max(0, limit - count),
    reset: resetTimestamp,
  };
}

/**
 * Checks and increments daily quota scoped by signed browser session ID (`tv_ai_sid`)
 * so clearing cookies or hopping VPN IPs cannot unlock extra free Bedrock spend.
 */
export async function checkSessionRateLimit(
  sessionId: string,
  costWeight = 1,
): Promise<RateLimitResult> {
  const limit = getDailyLimit();
  const hashedSid = await sha256(`sid:${sessionId}`);
  const dateStr = new Date().toISOString().split('T')[0];
  const key = `rate_limit_sid:${hashedSid}:${dateStr}`;
  const ttlSeconds = getSecondsUntilMidnight();

  const { count, resetTimestamp } = await incrKey(key, costWeight, ttlSeconds, hashedSid);
  return {
    allowed: count <= limit,
    limit,
    remaining: Math.max(0, limit - count),
    reset: resetTimestamp,
  };
}

/**
 * Read-only lookup of remaining quota for status endpoints without consuming a request.
 */
export async function getAiRateLimitStatus(
  ip: string,
  sessionId?: string | null,
): Promise<RateLimitResult> {
  const limit = getDailyLimit();
  const hashedIp = await sha256(ip);
  const dateStr = new Date().toISOString().split('T')[0];
  const ttlSeconds = getSecondsUntilMidnight();
  const defaultReset = Date.now() + ttlSeconds * 1000;

  const ipData = await readKeyCount(`rate_limit:${hashedIp}:${dateStr}`);
  let maxCount = ipData?.count ?? 0;
  let resetTime = ipData?.resetTime ?? defaultReset;

  if (sessionId) {
    const hashedSid = await sha256(`sid:${sessionId}`);
    const sidData = await readKeyCount(`rate_limit_sid:${hashedSid}:${dateStr}`);
    if (sidData && sidData.count > maxCount) {
      maxCount = sidData.count;
      if (sidData.resetTime) resetTime = sidData.resetTime;
    }
  }

  return {
    allowed: maxCount < limit,
    limit,
    remaining: Math.max(0, limit - maxCount),
    reset: resetTime,
  };
}
