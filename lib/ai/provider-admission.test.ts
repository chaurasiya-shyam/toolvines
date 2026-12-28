import { afterEach, expect, test, vi } from 'vitest';
import { GeminiProvider } from './providers/gemini-provider';
import { GroqProvider } from './providers/groq-provider';
import { logStructured } from './types';

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test('Gemini keeps API key out of URL, caps output and admits every retry', async () => {
  vi.stubEnv('GEMINI_API_KEY', 'unit-test-key');
  const admit = vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false);
  const fetchMock = vi.fn().mockRejectedValueOnce(new Error('private-provider-error'));
  vi.stubGlobal('fetch', fetchMock);
  await expect(new GeminiProvider().generate('private prompt','system', 500, admit)).rejects.toThrow('budget admission refused');
  expect(admit).toHaveBeenCalledTimes(2);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).not.toContain('unit-test-key');
  expect(init.headers['x-goog-api-key']).toBe('unit-test-key');
  expect(init.redirect).toBe('error');
  expect(JSON.parse(init.body).generationConfig.maxOutputTokens).toBe(500);
});

test('Groq caps completion and rejects next attempt when admission refused', async () => {
  vi.stubEnv('GROQ_API_KEY', 'unit-test-key');
  const admit = vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false);
  const fetchMock = vi.fn().mockResolvedValueOnce({ ok: false, status: 503 });
  vi.stubGlobal('fetch', fetchMock);
  await expect(new GroqProvider().generate('private prompt','system', 650, admit)).rejects.toThrow('budget admission refused');
  expect(admit).toHaveBeenCalledTimes(2);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).max_completion_tokens).toBe(650);
});

test('structured logs discard raw IP and remote error contents', () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  logStructured({ timestamp: '2026-12-28T00:00:00Z', level: 'WARN', event: 'provider_error', error: 'private-document/key-secret', ip: '10.20.30.40' });
  const output = JSON.parse(log.mock.calls[0][0]);
  expect(output).toMatchObject({ event: 'provider_error', error: 'operation_failed' });
  expect(output).not.toHaveProperty('ip');
  expect(JSON.stringify(output)).not.toContain('private-document');
});

test('structured logs keep only a fixed error category', () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  const cases: [string, string][] = [
    ['Groq HTTP 429 for user secret-prompt', 'http_429'],
    ['ThrottlingException: Rate exceeded', 'throttled'],
    ['The operation was aborted due to timeout', 'timeout'],
    ['fetch failed: ECONNRESET 10.0.0.1', 'unavailable'],
    ['UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN is missing. Redis caching and rate limiting will fall back', 'not_configured'],
    ['Rate limit exceeded for this key', 'throttled'],
    ['private text only', 'operation_failed'],
  ];
  for (const [error, expected] of cases) {
    log.mockClear();
    logStructured({ timestamp: '2026-12-28T00:00:00Z', level: 'WARN', event: 'provider_error', error });
    const output = JSON.parse(log.mock.calls[0][0]);
    expect(output.error).toBe(expected);
    expect(JSON.stringify(output)).not.toMatch(/secret-prompt|10\.0\.0\.1|private text/);
  }
});
