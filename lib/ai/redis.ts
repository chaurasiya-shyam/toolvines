import { isDynamoAiStateConfigured } from './dynamodb-store';
import { logStructured } from './types';

export class UpstashRedis {
  private url: string;
  private token: string;
  private isConfigured: boolean;

  constructor() {
    this.url = (process.env.UPSTASH_REDIS_REST_URL || '').trim();
    this.token = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
    this.isConfigured = !!(this.url && this.token);

    if (!this.isConfigured && !isDynamoAiStateConfigured()) {
      logStructured({
        timestamp: new Date().toISOString(),
        level: 'WARN',
        event: 'redis_client_init_failed',
        error: 'UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN is missing. Redis caching and rate limiting will fall back to local/disabled state.',
      });
    }
  }

  private async executeCommand<T>(command: any[]): Promise<T | null> {
    if (!this.isConfigured) {
      return null;
    }

    try {
      const response = await fetch(this.url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(command),
        // Set a reasonable timeout for Redis operations to avoid blocking Vercel functions
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'ERROR',
          event: 'redis_http_error',
          error: `HTTP ${response.status}: ${errorText}`,
          provider: 'redis',
        });
        return null;
      }

      const data = await response.json();
      if (data && 'error' in data) {
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'ERROR',
          event: 'redis_command_error',
          error: data.error,
          provider: 'redis',
        });
        return null;
      }

      return data.result as T;
    } catch (err: any) {
      logStructured({
        timestamp: new Date().toISOString(),
        level: 'ERROR',
        event: 'redis_client_exception',
        error: err?.message || String(err),
        provider: 'redis',
      });
      return null;
    }
  }

  /**
   * Get a key value.
   */
  async get(key: string): Promise<string | null> {
    return this.executeCommand<string | null>(['GET', key]);
  }

  /**
   * Set a key value with an optional TTL (in seconds).
   */
  async set(key: string, value: string, exSeconds?: number): Promise<boolean> {
    const cmd = exSeconds 
      ? ['SET', key, value, 'EX', exSeconds]
      : ['SET', key, value];
    const res = await this.executeCommand<string>(cmd);
    return res === 'OK';
  }

  /**
   * Increment a key. Returns the new value.
   */
  async incr(key: string): Promise<number> {
    const res = await this.executeCommand<number>(['INCR', key]);
    return res ?? 0;
  }

  async incrementWithTtl(key: string, ttl: number): Promise<number | null> {
    const script = `local count = redis.call('INCR', KEYS[1]); if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end; return count`;
    const r = await this.executeCommand<number>(['EVAL', script, 1, key, ttl]);
    return r !== null && Number.isSafeInteger(r) && r > 0 ? r : null;
  }

  /** Both daily counters share one atomic Redis script; failure never authorizes spend. */
  async reserveBudget(usdKey: string, reqKey: string, delta: number, usdCap: number, reqCap: number, ttl: number): Promise<{ allowed: boolean; spent: number } | null> {
    const script = `
      local spent = tonumber(redis.call('GET', KEYS[1]) or '0')
      local reqs = tonumber(redis.call('GET', KEYS[2]) or '0')
      if not spent or not reqs or spent < 0 or reqs < 0 then return redis.error_reply('invalid budget counters') end
      local nextSpent = spent + tonumber(ARGV[1])
      if nextSpent > tonumber(ARGV[2]) or reqs + 1 > tonumber(ARGV[3]) then return {0, spent} end
      redis.call('SET', KEYS[1], nextSpent, 'EX', ARGV[4])
      redis.call('SET', KEYS[2], reqs + 1, 'EX', ARGV[4])
      return {1, nextSpent}
    `;
    const r = await this.executeCommand<number[]>(['EVAL', script, 2, usdKey, reqKey, delta, usdCap, reqCap, ttl]);
    if (!Array.isArray(r) || r.length !== 2 || (r[0] !== 0 && r[0] !== 1) || !Number.isSafeInteger(r[1]) || r[1] < 0) return null;
    return { allowed: r[0] === 1, spent: r[1] };
  }

  /** Atomic, nonnegative reconciliation instead of a racy GET/SET. */
  async adjustBudget(key: string, delta: number, ttl: number): Promise<number | null> {
    const script = `
      local raw = redis.call('GET', KEYS[1])
      if not raw then return redis.error_reply('missing budget counter') end
      local value = tonumber(raw)
      if not value or value < 0 then return redis.error_reply('invalid budget counter') end
      local nextValue = math.max(0, value + tonumber(ARGV[1]))
      redis.call('SET', KEYS[1], nextValue, 'EX', ARGV[2])
      return nextValue
    `;
    const r = await this.executeCommand<number>(['EVAL', script, 1, key, delta, ttl]);
    return Number.isSafeInteger(r) && r !== null && r >= 0 ? r : null;
  }

  /**
   * Indicates whether Redis URL + token credentials are configured.
   */
  hasConfig(): boolean {
    return this.isConfigured;
  }

  /**
   * Set TTL on a key (in seconds).
   */
  async expire(key: string, seconds: number): Promise<boolean> {
    const res = await this.executeCommand<number>(['EXPIRE', key, seconds]);
    return res === 1;
  }
}

// Export singleton instance
export const redisClient = new UpstashRedis();
