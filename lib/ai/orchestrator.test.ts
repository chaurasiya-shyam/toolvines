import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { AI_UNAVAILABLE_MESSAGE, AIServiceOrchestrator, generateCacheKey } from './orchestrator';
import { redisClient } from './redis';

vi.mock('./providers/bedrock-provider', () => {
  return {
    isBedrockConfigured: vi.fn(() => process.env.AWS_BEDROCK_ENABLED === 'true'),
    getBedrockRegion: vi.fn(() => 'ap-south-1'),
    BedrockProvider: vi.fn().mockImplementation(function () {
      return {
        generate: vi.fn(),
        invokeConverse: vi.fn(),
        invokeConverseStream: vi.fn(),
      };
    }),
  };
});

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
  let originalBedrockEnabled: string | undefined;
  let originalGeminiKey: string | undefined;
  let originalGroqKey: string | undefined;

  beforeEach(() => {
    originalBedrockEnabled = process.env.AWS_BEDROCK_ENABLED;
    originalGeminiKey = process.env.GEMINI_API_KEY;
    originalGroqKey = process.env.GROQ_API_KEY;
    delete process.env.AWS_BEDROCK_ENABLED;
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    process.env.GROQ_API_KEY = 'test-groq-key';

    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    orchestrator = new AIServiceOrchestrator();
  });

  afterEach(() => {
    if (originalBedrockEnabled === undefined) {
      delete process.env.AWS_BEDROCK_ENABLED;
    } else {
      process.env.AWS_BEDROCK_ENABLED = originalBedrockEnabled;
    }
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

  test('cache keys keep the case and line breaks that matter in code', async () => {
    const original = await generateCacheKey('ai-documentation-generator', 'function Add(a) {}');
    expect(await generateCacheKey('ai-documentation-generator', 'function add(a) {}')).not.toBe(original);
    expect(await generateCacheKey('ai-documentation-generator', '  function Add(a) {}\n')).toBe(original);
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

    const res = await orchestrator.processRequest({ tool: 'test-tool', prompt: 'test prompt' });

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

    const res = await orchestrator.processRequest({ tool: 'test-tool', prompt: 'test prompt' });

    expect(res).toEqual({
      success: true,
      provider: 'gemini',
      providerType: 'gemini',
      cached: false,
      data: 'gemini output',
    });

    expect(geminiMock.generate).toHaveBeenCalledWith('test prompt', expect.any(String), expect.any(Number), expect.any(Function), expect.any(Function));
    expect(redisClient.set).toHaveBeenCalled();
  });

  test('falls back to Groq if Gemini fails and saves Groq response to cache', async () => {
    vi.spyOn(redisClient, 'get').mockResolvedValue(null);
    vi.spyOn(redisClient, 'set').mockResolvedValue(true);

    const geminiMock = orchestrator['geminiProvider'] as any;
    geminiMock.generate.mockRejectedValue(new Error('Gemini quota exceeded'));

    const groqMock = orchestrator['groqProvider'] as any;
    groqMock.generate.mockResolvedValue('groq fallback output');

    const res = await orchestrator.processRequest({ tool: 'test-tool', prompt: 'test prompt' });

    expect(res).toEqual({
      success: true,
      provider: 'groq',
      providerType: 'groq',
      cached: false,
      data: 'groq fallback output',
    });

    expect(geminiMock.generate).toHaveBeenCalled();
    expect(groqMock.generate).toHaveBeenCalledWith('test prompt', expect.any(String), expect.any(Number), expect.any(Function), expect.any(Function));
    expect(redisClient.set).toHaveBeenCalled();
  });

  test('says so when every provider fails, instead of inventing an answer', async () => {
    vi.spyOn(redisClient, 'get').mockResolvedValue(null);

    const geminiMock = orchestrator['geminiProvider'] as any;
    geminiMock.generate.mockRejectedValue(new Error('Gemini quota exceeded 429'));

    const groqMock = orchestrator['groqProvider'] as any;
    groqMock.generate.mockRejectedValue(new Error('Groq rate limited 429'));

    const res = await orchestrator.processRequest({ tool: 'sql-query-generator', prompt: 'Top 10 customers' });

    expect(res).toEqual({ success: false, cached: false, message: AI_UNAVAILABLE_MESSAGE });
  });

  test('reports a failure when no provider is configured', async () => {
    delete process.env.AWS_BEDROCK_ENABLED;
    delete process.env.GEMINI_API_KEY;
    delete process.env.GROQ_API_KEY;
    const noKeyOrchestrator = new AIServiceOrchestrator();

    const res = await noKeyOrchestrator.processRequest({ tool: 'ai-email-writer', prompt: 'Send meeting update to client' });

    expect(res).toEqual({ success: false, cached: false, message: AI_UNAVAILABLE_MESSAGE });
  });

  test('prioritizes Amazon Bedrock with tier routing when enabled and passes options cleanly', async () => {
    process.env.AWS_BEDROCK_ENABLED = 'true';
    const bedrockOrchestrator = new AIServiceOrchestrator();
    vi.spyOn(redisClient, 'get').mockResolvedValue(null);
    const setSpy = vi.spyOn(redisClient, 'set').mockResolvedValue(true);

    const bedrockMock = bedrockOrchestrator['bedrockProvider'] as any;
    bedrockMock.invokeConverse.mockResolvedValue({
      text: 'SELECT id FROM orders LIMIT 10;',
      modelId: 'in.anthropic.claude-haiku-4-5-20251001-v1:0',
      usage: { inputTokens: 80, outputTokens: 15 },
    });

    const res = await bedrockOrchestrator.processRequest({
      tool: 'sql-query-generator',
      prompt: 'Get latest orders',
      options: { sqlDialect: 'PostgreSQL' },
    });

    expect(res.success).toBe(true);
    expect(res.provider).toBe('bedrock');
    expect(res.providerType).toBe('bedrock');
    expect(res.model).toBe('in.anthropic.claude-haiku-4-5-20251001-v1:0');
    expect(res.data).toContain('SELECT');
    expect(bedrockMock.invokeConverse).toHaveBeenCalledWith(
      expect.objectContaining({
        modelId: 'in.anthropic.claude-haiku-4-5-20251001-v1:0',
        systemPrompt: expect.stringContaining('PostgreSQL'),
      }),
    );
    expect(setSpy).toHaveBeenCalled();
  });

  test('does not read or write shared cache for non-cacheable PII tools or multi-turn chats', async () => {
    process.env.AWS_BEDROCK_ENABLED = 'true';
    const bedrockOrchestrator = new AIServiceOrchestrator();
    const getSpy = vi.spyOn(redisClient, 'get').mockResolvedValue(null);
    const setSpy = vi.spyOn(redisClient, 'set').mockResolvedValue(true);

    const bedrockMock = bedrockOrchestrator['bedrockProvider'] as any;
    bedrockMock.invokeConverse.mockResolvedValue({
      text: 'Confidential draft email',
      modelId: 'apac.amazon.nova-lite-v1:0',
    });

    await bedrockOrchestrator.processRequest({
      tool: 'ai-email-writer',
      prompt: 'Draft salary negotiation email for John Doe',
    });

    await bedrockOrchestrator.processRequest({
      tool: 'sql-query-generator',
      prompt: 'Make it MySQL',
      messages: [
        { role: 'user', content: 'Get active users' },
        { role: 'assistant', content: 'SELECT * FROM users;' },
        { role: 'user', content: 'Filter by active=true' },
      ],
    });

    expect(getSpy).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
  });

  test('cache keys vary cleanly when tool options differ', async () => {
    const pgKey = await generateCacheKey('sql-query-generator', 'top 10 orders', {
      sqlDialect: 'PostgreSQL',
    });
    const mysqlKey = await generateCacheKey('sql-query-generator', 'top 10 orders', {
      sqlDialect: 'MySQL',
    });
    expect(pgKey).not.toBe(mysqlKey);
  });

  test('streamRequest does not retry Bedrock via invokeConverse or emit false bedrock meta when Bedrock streaming fails', async () => {
    process.env.AWS_BEDROCK_ENABLED = 'true';
    delete process.env.GEMINI_API_KEY;
    delete process.env.GROQ_API_KEY;

    const bedrockOrchestrator = new AIServiceOrchestrator();
    vi.spyOn(redisClient, 'get').mockResolvedValue(null);

    const bedrockMock = bedrockOrchestrator['bedrockProvider'] as any;
    bedrockMock.invokeConverseStream.mockImplementation(async function* () {
      throw new Error('ThrottlingException: Too many tokens per day');
    });

    const events: Array<{ type: string; provider?: string }> = [];
    for await (const ev of bedrockOrchestrator.streamRequest({
      tool: 'ai-email-writer',
      prompt: 'Send weekly status update',
    })) {
      events.push({ type: ev.type, provider: 'provider' in ev ? ev.provider : undefined });
    }

    expect(bedrockMock.invokeConverse).not.toHaveBeenCalled();
    expect(events).toEqual([{ type: 'error', provider: undefined }]);
  });
});
