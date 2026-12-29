import { afterEach, expect, test, vi } from 'vitest';
import { GEMINI_CANDIDATE_MODELS, GeminiProvider } from './providers/gemini-provider';
import { GROQ_CANDIDATE_MODELS, GROQ_REASONING_ALLOWANCE_TOKENS, GroqProvider } from './providers/groq-provider';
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
  const body = JSON.parse(fetchMock.mock.calls[0][1].body);
  // Answer budget plus a small, separate allowance for low-effort reasoning.
  expect(body.max_completion_tokens).toBe(650 + GROQ_REASONING_ALLOWANCE_TOKENS);
  expect(body).toMatchObject({ model: GROQ_CANDIDATE_MODELS[0], reasoning_effort: 'low', include_reasoning: false });
});

test('Gemini uses current models with thinking off and reports measured usage', async () => {
  vi.stubEnv('GEMINI_API_KEY', 'unit-test-key');
  const settle = vi.fn().mockResolvedValue(undefined);
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({ ok: false, status: 429 })
    .mockResolvedValueOnce({ ok: true, json: async () => ({
      candidates: [{ content: { parts: [{ text: 'answer' }] } }],
      usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 40, thoughtsTokenCount: 5 },
    }) });
  vi.stubGlobal('fetch', fetchMock);
  const text = await new GeminiProvider().generate('p', 's', 300, vi.fn().mockResolvedValue(true), settle);
  expect(text).toBe('answer');
  expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual(
    GEMINI_CANDIDATE_MODELS.map((model) => expect.stringContaining(`/models/${model}:generateContent`)));
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).generationConfig.thinkingConfig).toEqual({ thinkingBudget: 0 });
  expect(settle.mock.calls.map(([outcome]) => outcome)).toEqual([
    { model: GEMINI_CANDIDATE_MODELS[0], kind: 'rejected' },
    { model: GEMINI_CANDIDATE_MODELS[1], kind: 'usage', inputTokens: 120, outputTokens: 45 },
  ]);
});

test('Groq server errors keep the reservation; usage settles the successful attempt', async () => {
  vi.stubEnv('GROQ_API_KEY', 'unit-test-key');
  const settle = vi.fn().mockResolvedValue(undefined);
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({ ok: false, status: 503 })
    .mockResolvedValueOnce({ ok: true, json: async () => ({
      choices: [{ message: { content: 'ok' } }], usage: { prompt_tokens: 90, completion_tokens: 30 },
    }) });
  vi.stubGlobal('fetch', fetchMock);
  await new GroqProvider().generate('p', 's', 300, vi.fn().mockResolvedValue(true), settle);
  expect(settle.mock.calls.map(([outcome]) => outcome)).toEqual([
    { model: GROQ_CANDIDATE_MODELS[0], kind: 'unknown' },
    { model: GROQ_CANDIDATE_MODELS[1], kind: 'usage', inputTokens: 90, outputTokens: 30 },
  ]);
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
