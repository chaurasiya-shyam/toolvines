import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { AIServiceOrchestrator, normalizePrompt, generateCacheKey } from './orchestrator';
import { redisClient } from './redis';
import { GeminiProvider } from './providers/gemini-provider';
import { GroqProvider } from './providers/groq-provider';

// Mock the providers
vi.mock('./providers/gemini-provider', () => {
  return {
    GeminiProvider: vi.fn().mockImplementation(function () {
      return {
        generate: vi.fn(),
      };
    }),
  };
});

vi.mock('./providers/groq-provider', () => {
  return {
    GroqProvider: vi.fn().mockImplementation(function () {
      return {
        generate: vi.fn(),
      };
    }),
  };
});

describe('AI Service Orchestrator', () => {
  let orchestrator: AIServiceOrchestrator;
  let originalGeminiKey: string | undefined;
  let originalGroqKey: string | undefined;

  beforeEach(() => {
    // Stub API keys so the constructor marks both providers as available.
    // The actual network calls are fully mocked via vi.mock above.
    originalGeminiKey = process.env.GEMINI_API_KEY;
    originalGroqKey = process.env.GROQ_API_KEY;
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    process.env.GROQ_API_KEY = 'test-groq-key';

    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    orchestrator = new AIServiceOrchestrator();
  });

  afterEach(() => {
    // Restore original env values
    if (originalGeminiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalGeminiKey;
    }
    if (originalGroqKey === undefined) {
      delete process.env.GROQ_API_KEY;
    } else {
      process.env.GROQ_API_KEY = originalGroqKey;
    }
    vi.restoreAllMocks();
  });

  test('normalizePrompt trims, lowercases, and compresses spaces', () => {
    const raw = '  This   is  a\n\nTest   ';
    expect(normalizePrompt(raw)).toBe('this is a test');
  });

  test('generateCacheKey generates correct prefix and length', async () => {
    const key = await generateCacheKey('pdf-summary', 'content to summarize');
    expect(key.startsWith('ai_cache:')).toBe(true);
    expect(key.length).toBe(9 + 64); // "ai_cache:" + 64 char SHA256 hex
  });

  test('returns cached value on Redis hit without invoking providers', async () => {
    const cachedObject = { provider: 'gemini', data: 'cached response' };
    vi.spyOn(redisClient, 'get').mockResolvedValue(JSON.stringify(cachedObject));
    
    // Grab mock provider instances
    const geminiMock = orchestrator['geminiProvider'] as any;
    const groqMock = orchestrator['groqProvider'] as any;

    const res = await orchestrator.process('test-tool', 'test prompt');

    expect(res).toEqual({
      success: true,
      provider: 'gemini',
      cached: true,
      data: 'cached response',
    });

    expect(redisClient.get).toHaveBeenCalled();
    expect(geminiMock.generate).not.toHaveBeenCalled();
    expect(groqMock.generate).not.toHaveBeenCalled();
  });

  test('calls Gemini on cache miss and writes success to cache', async () => {
    vi.spyOn(redisClient, 'get').mockResolvedValue(null);
    vi.spyOn(redisClient, 'set').mockResolvedValue(true);

    const geminiMock = orchestrator['geminiProvider'] as any;
    geminiMock.generate.mockResolvedValue('gemini output');

    const res = await orchestrator.process('test-tool', 'test prompt');

    expect(res).toEqual({
      success: true,
      provider: 'gemini',
      cached: false,
      data: 'gemini output',
    });

    expect(geminiMock.generate).toHaveBeenCalledWith('test prompt', expect.any(String));
    expect(redisClient.set).toHaveBeenCalled();
  });

  test('falls back to Groq if Gemini fails and saves Groq response to cache', async () => {
    vi.spyOn(redisClient, 'get').mockResolvedValue(null);
    vi.spyOn(redisClient, 'set').mockResolvedValue(true);

    const geminiMock = orchestrator['geminiProvider'] as any;
    geminiMock.generate.mockRejectedValue(new Error('Gemini quota exceeded'));

    const groqMock = orchestrator['groqProvider'] as any;
    groqMock.generate.mockResolvedValue('groq fallback output');

    const res = await orchestrator.process('test-tool', 'test prompt');

    expect(res).toEqual({
      success: true,
      provider: 'groq',
      cached: false,
      data: 'groq fallback output',
    });

    expect(geminiMock.generate).toHaveBeenCalled();
    expect(groqMock.generate).toHaveBeenCalledWith('test prompt', expect.any(String));
    expect(redisClient.set).toHaveBeenCalled();
  });

  test('returns friendly error message if both providers fail', async () => {
    vi.spyOn(redisClient, 'get').mockResolvedValue(null);

    const geminiMock = orchestrator['geminiProvider'] as any;
    geminiMock.generate.mockRejectedValue(new Error('Gemini failed'));

    const groqMock = orchestrator['groqProvider'] as any;
    groqMock.generate.mockRejectedValue(new Error('Groq failed'));

    const res = await orchestrator.process('test-tool', 'test prompt');

    expect(res.success).toBe(false);
    expect(res.cached).toBe(false);
    expect(res.message).toContain('temporarily unavailable');
  });
});
