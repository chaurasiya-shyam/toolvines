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
