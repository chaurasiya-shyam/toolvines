import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { UpstashRedis } from './redis';

describe('UpstashRedis Client', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  test('gracefully degrades if environment variables are missing', async () => {
    process.env.UPSTASH_REDIS_REST_URL = '';
    process.env.UPSTASH_REDIS_REST_TOKEN = '';

    const redis = new UpstashRedis();
    const getRes = await redis.get('key');
    const setRes = await redis.set('key', 'value');
    const incrRes = await redis.incr('key');
    const expRes = await redis.expire('key', 10);

    expect(getRes).toBeNull();
    expect(setRes).toBe(false);
    expect(incrRes).toBe(0);
    expect(expRes).toBe(false);
  });

  test('successfully executes command on configured Upstash instance', async () => {
    process.env.UPSTASH_REDIS_REST_URL = 'https://mock-redis.upstash.io';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'mock-token';

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ result: 'OK' }),
    });
    globalThis.fetch = fetchMock;

    const redis = new UpstashRedis();
    const setRes = await redis.set('my-key', 'my-val', 3600);

    expect(setRes).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith('https://mock-redis.upstash.io', expect.objectContaining({
      method: 'POST',
      headers: {
        Authorization: 'Bearer mock-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', 'my-key', 'my-val', 'EX', 3600]),
    }));
  });

  test('returns null / false when Redis HTTP command fails', async () => {
    process.env.UPSTASH_REDIS_REST_URL = 'https://mock-redis.upstash.io';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'mock-token';

    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => 'Internal Server Error',
    });
    globalThis.fetch = fetchMock;

    const redis = new UpstashRedis();
    const getRes = await redis.get('some-key');
    expect(getRes).toBeNull();
  });
});

test('atomic budget calls validate Redis responses and do not authorize a failed request', async () => {
  const oldFetch = globalThis.fetch;
  const oldUrl = process.env.UPSTASH_REDIS_REST_URL;
  const oldToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  try {
    process.env.UPSTASH_REDIS_REST_URL = 'https://mock-redis.upstash.io';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token';
    const client = new UpstashRedis();
    const mock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: [1, 5] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: [0, 5] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: null }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: 3 }) });
    globalThis.fetch = mock;
    expect(await client.reserveBudget('spend', 'reqs', 5, 10, 3, 100)).toEqual({ allowed: true, spent: 5 });
    expect(await client.reserveBudget('spend', 'reqs', 5, 10, 3, 100)).toEqual({ allowed: false, spent: 5 });
    expect(await client.reserveBudget('spend', 'reqs', 5, 10, 3, 100)).toBeNull();
    expect(await client.adjustBudget('spend', -2, 100)).toBe(3);
    const command = JSON.parse(mock.mock.calls[0][1].body);
    expect(command.slice(2)).toEqual([2, 'spend', 'reqs', 5, 10, 3, 100]);
    expect(command[0]).toBe('EVAL');
  } finally {
    globalThis.fetch = oldFetch;
    if (oldUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL; else process.env.UPSTASH_REDIS_REST_URL = oldUrl;
    if (oldToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN; else process.env.UPSTASH_REDIS_REST_TOKEN = oldToken;
  }
});
