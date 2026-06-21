import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { checkAiRateLimit, sha256 } from './rate-limiter-service';
import { redisClient } from './redis';

describe('Rate Limiter Service', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('hashes string to valid sha256 format', async () => {
    const hashed = await sha256('127.0.0.1');
    expect(hashed).toHaveLength(64);
    // Matches standard SHA256 hexadecimal format
    expect(hashed).toMatch(/^[a-f0-9]{64}$/);
    
    // Check identical values have identical hashes
    const hashed2 = await sha256('127.0.0.1');
    expect(hashed).toBe(hashed2);
  });

  test('enforces daily rate limits using memory cache fallback when Redis is unconfigured', async () => {
    // Force redis client to fail or return unconfigured values (which leads to fallback)
    vi.spyOn(redisClient, 'incr').mockRejectedValue(new Error('Redis Down'));

    const ip = '192.168.1.1';

    // 20 requests should be allowed
    for (let i = 0; i < 20; i++) {
      const res = await checkAiRateLimit(ip);
      expect(res.allowed).toBe(true);
      expect(res.remaining).toBe(20 - (i + 1));
      expect(res.limit).toBe(20);
    }

    // 21st request should be blocked
    const resBlocked = await checkAiRateLimit(ip);
    expect(resBlocked.allowed).toBe(false);
    expect(resBlocked.remaining).toBe(0);
  });

  test('enforces rate limits via Redis when Redis is functioning', async () => {
    let mockIncr = 0;
    vi.spyOn(redisClient, 'incr').mockImplementation(async () => {
      mockIncr++;
      return mockIncr;
    });
    vi.spyOn(redisClient, 'expire').mockResolvedValue(true);

    const ip = '10.0.0.5';

    // First request
    const res1 = await checkAiRateLimit(ip);
    expect(res1.allowed).toBe(true);
    expect(res1.remaining).toBe(19);
    expect(redisClient.incr).toHaveBeenCalled();
    expect(redisClient.expire).toHaveBeenCalled();

    // Fast-forward increment mock to 21
    mockIncr = 21;
    const resBlocked = await checkAiRateLimit(ip);
    expect(resBlocked.allowed).toBe(false);
    expect(resBlocked.remaining).toBe(0);
  });
});
