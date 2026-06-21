import { redisClient } from './redis';
import { RateLimitResult, logStructured } from './types';

// Local memory cache fallback if Redis is down or not configured
const memoryCache = new Map<string, { count: number; resetTime: number }>();

const DAILY_LIMIT = 20;

/**
 * Generates a SHA-256 hash of a string (such as an IP address).
 */
export async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Computes the remaining milliseconds until midnight UTC.
 */
function getSecondsUntilMidnight(): number {
  const now = new Date();
  const nextMidnight = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0, 0, 0, 0
  ));
  return Math.ceil((nextMidnight.getTime() - now.getTime()) / 1000);
}

/**
 * Checks and increments the rate limit for a given IP.
 * Limit: 20 requests per IP per day.
 */
export async function checkAiRateLimit(ip: string): Promise<RateLimitResult> {
  const hashedIp = await sha256(ip);
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0]; // YYYY-MM-DD
  const key = `rate_limit:${hashedIp}:${dateStr}`;

  const secondsUntilMidnight = getSecondsUntilMidnight();
  const resetTimestamp = Date.now() + (secondsUntilMidnight * 1000);

  // If Redis is configured, use it
  try {
    const count = await redisClient.incr(key);
    if (count > 0) {
      // Set TTL to expire at midnight UTC or 24h
      if (count === 1) {
        await redisClient.expire(key, secondsUntilMidnight);
      }

      const allowed = count <= DAILY_LIMIT;
      return {
        allowed,
        limit: DAILY_LIMIT,
        remaining: Math.max(0, DAILY_LIMIT - count),
        reset: resetTimestamp,
      };
    }
  } catch (err: any) {
    logStructured({
      timestamp: new Date().toISOString(),
      level: 'WARN',
      event: 'redis_rate_limit_failed',
      error: err?.message || String(err),
      ip: hashedIp,
    });
  }

  // Fallback to local memory cache rate limiting
  const memoryKey = `${hashedIp}:${dateStr}`;
  const record = memoryCache.get(memoryKey);

  if (!record || Date.now() > record.resetTime) {
    const newRecord = {
      count: 1,
      resetTime: resetTimestamp,
    };
    memoryCache.set(memoryKey, newRecord);
    return {
      allowed: true,
      limit: DAILY_LIMIT,
      remaining: DAILY_LIMIT - 1,
      reset: resetTimestamp,
    };
  }

  if (record.count >= DAILY_LIMIT) {
    return {
      allowed: false,
      limit: DAILY_LIMIT,
      remaining: 0,
      reset: record.resetTime,
    };
  }

  record.count += 1;
  return {
    allowed: true,
    limit: DAILY_LIMIT,
    remaining: DAILY_LIMIT - record.count,
    reset: record.resetTime,
  };
}
