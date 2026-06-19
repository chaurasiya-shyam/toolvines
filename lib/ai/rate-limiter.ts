// Lightweight rate limiter for serverless environment.
// Automatically upgrades to Upstash Redis dynamically if keys are present.
const memoryCache = new Map<string, { count: number; resetTime: number }>();

export async function checkAiRateLimit(identifier: string) {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (upstashUrl && upstashToken) {
    try {
      // @ts-expect-error - upstash/redis package is loaded dynamically if credentials are provided
      const { Redis } = await import('@upstash/redis');
      // @ts-expect-error - upstash/ratelimit package is loaded dynamically if credentials are provided
      const { Ratelimit } = await import('@upstash/ratelimit');

      const redis = new Redis({ url: upstashUrl, token: upstashToken });
      const ratelimit = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(5, '24h'), // 5 requests per 24h for AI endpoints
      });

      const { success, limit, remaining, reset } = await ratelimit.limit(identifier);
      return { allowed: success, limit, remaining, reset };
    } catch (err) {
      console.error('Upstash Redis rate limiting failed, falling back to local memory:', err);
    }
  }

  // Fallback to local memory rate limiting
  const now = Date.now();
  const resetInterval = 24 * 60 * 60 * 1000; // 24 hours
  const limit = 5; // Default 5 requests per day for anonymous users

  const userRecord = memoryCache.get(identifier);

  if (!userRecord || now > userRecord.resetTime) {
    const record = { count: 1, resetTime: now + resetInterval };
    memoryCache.set(identifier, record);
    return { allowed: true, limit, remaining: limit - 1, reset: record.resetTime };
  }

  if (userRecord.count >= limit) {
    return { allowed: false, limit, remaining: 0, reset: userRecord.resetTime };
  }

  userRecord.count += 1;
  return { allowed: true, limit, remaining: limit - userRecord.count, reset: userRecord.resetTime };
}
