import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { BedrockProvider, isBedrockConfigured, resetBedrockModelCooldownsForTests } from './providers/bedrock-provider';
import { ALLOWED_AI_TOOLS, getAiTaskSpec, isKnownAiTool } from './task-specs';
import { splitTextIntoFormattingChunks } from './ocr-formatter';
import { validateAiRequestOrigin, resolveClientIp } from './http-security';
import { GET as getAiStatus } from '@/app/api/ai/status/route';
import { POST as postAiProcess } from '@/app/api/ai/process/route';
import { POST as postAiStream } from '@/app/api/ai/stream/route';
import { aiService } from './orchestrator';
import { redisClient } from './redis';
import { checkAiRateLimit, getAiRateLimitStatus } from './rate-limiter-service';
import { AiMarkdown } from '@/components/tools/ai/AiMarkdown';

describe('Amazon Bedrock Integration & Security Audit Verification', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.AWS_BEDROCK_ENABLED;
  });

  test('BedrockProvider invokes ConverseCommand and falls back on ThrottlingException', async () => {
    const mockSend = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('Rate exceeded'), { name: 'ThrottlingException' }))
      .mockResolvedValueOnce({
        output: {
          message: {
            content: [{ text: 'SELECT id FROM users WHERE active = true;' }],
          },
        },
        usage: { inputTokens: 42, outputTokens: 12 },
      });

    const admit = vi.fn().mockResolvedValue(true);
    const provider = new BedrockProvider(5000, { send: mockSend } as any);
    const res = await provider.invokeConverse({
      modelId: 'in.anthropic.claude-haiku-4-5-20251001-v1:0',
      fallbackModelId: 'apac.amazon.nova-pro-v1:0',
      admit,
      systemPrompt: 'Write SQL.',
      messages: [{ role: 'user', content: 'Get active users' }],
      maxTokens: 300,
      temperature: 0.1,
    });

    expect(mockSend).toHaveBeenCalledTimes(2);
    expect(admit).toHaveBeenNthCalledWith(1, 'in.anthropic.claude-haiku-4-5-20251001-v1:0');
    expect(admit).toHaveBeenNthCalledWith(2, 'apac.amazon.nova-pro-v1:0');
    expect(res.modelId).toBe('apac.amazon.nova-pro-v1:0');
    expect(res.text).toContain('SELECT id FROM users');
    expect(res.usage).toEqual({ inputTokens: 42, outputTokens: 12 });
  });

  test('Bedrock refuses unadmitted fallback after an ambiguous failure', async () => {
    const mockSend = vi.fn().mockRejectedValueOnce(Object.assign(new Error('timeout'), { name: 'ModelTimeoutException' }));
    const admit = vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    const provider = new BedrockProvider(5000, { send: mockSend } as any);
    await expect(provider.invokeConverse({
      modelId: 'in.anthropic.claude-haiku-4-5-20251001-v1:0',
      fallbackModelId: 'apac.amazon.nova-pro-v1:0', admit, systemPrompt: 'Write SQL.',
      messages: [{ role: 'user', content: 'Get active users' }], maxTokens: 300, temperature: 0.1,
    })).rejects.toThrow('AI budget admission refused');
    expect(admit).toHaveBeenCalledTimes(2);
    expect(mockSend).toHaveBeenCalledTimes(1);
  });

  test('BedrockProvider extracts strict structured JSON from Converse toolUse blocks', async () => {
    const mockSend = vi.fn().mockResolvedValueOnce({
      output: {
        message: {
          content: [
            {
              toolUse: {
                name: 'apply_tool_settings',
                input: { width: 300, height: 300, format: 'jpeg', maxKb: 50, notes: 'Passport preset' },
              },
            },
          ],
        },
      },
      usage: { inputTokens: 90, outputTokens: 25 },
    });

    const provider = new BedrockProvider(5000, { send: mockSend } as any);
    const res = await provider.invokeConverse({
      modelId: 'apac.amazon.nova-micro-v1:0',
      systemPrompt: 'Extract settings.',
      messages: [{ role: 'user', content: '300x300 jpg under 50kb' }],
      maxTokens: 250,
      temperature: 0,
      structuredTool: {
        name: 'apply_tool_settings',
        description: 'Extract settings',
        schema: { type: 'object', properties: { width: { type: 'number' } } },
      },
    });

    expect(res.structuredJson).toEqual({
      width: 300,
      height: 300,
      format: 'jpeg',
      maxKb: 50,
      notes: 'Passport preset',
    });
  });

  test('BedrockProvider yields streaming delta events via ConverseStreamCommand', async () => {
    const mockSend = vi.fn().mockResolvedValueOnce({
      stream: (async function* () {
        yield { contentBlockDelta: { delta: { text: 'Hello ' } } };
        yield { contentBlockDelta: { delta: { text: 'Bedrock!' } } };
        yield { metadata: { usage: { inputTokens: 10, outputTokens: 5 } } };
      })(),
    });

    const provider = new BedrockProvider(5000, { send: mockSend } as any);
    const events: string[] = [];
    for await (const ev of provider.invokeConverseStream({
      modelId: 'apac.amazon.nova-lite-v1:0',
      systemPrompt: 'Say hi.',
      messages: [{ role: 'user', content: 'Hi' }],
      maxTokens: 100,
      temperature: 0.2,
    })) {
      if (ev.type === 'delta') events.push(ev.text);
    }

    expect(events.join('')).toBe('Hello Bedrock!');
  });

  test('Task spec registry covers every production AI tool and excludes retired tools', () => {
    expect(ALLOWED_AI_TOOLS.length).toBe(19);
    expect(isKnownAiTool('sql-query-generator')).toBe(true);
    expect(isKnownAiTool('requirement-parser')).toBe(true);
    expect(isKnownAiTool('case-converter')).toBe(true);
    expect(isKnownAiTool('biodata-maker')).toBe(false);
    expect(isKnownAiTool('resume-builder')).toBe(false);
    expect(isKnownAiTool('video-editor')).toBe(false);
    for (const id of ['ai-sop-generator', 'commit-message-generator', 'user-story-generator', 'ai-documentation-generator']) expect(isKnownAiTool(id)).toBe(false);

    const sqlSpec = getAiTaskSpec('sql-query-generator');
    expect(sqlSpec.buildSystemPrompt({ sqlDialect: 'MySQL' })).toContain('MySQL');
    expect(sqlSpec.cacheable).toBe(true);

    const emailSpec = getAiTaskSpec('ai-email-writer');
    expect(emailSpec.cacheable).toBe(false);
  });

  test('Origin validation and CloudFront IP extraction protect against spoofing', () => {
    const allowed = validateAiRequestOrigin(
      new Request('https://toolvines.com/api/ai/process', {
        method: 'POST',
        headers: { origin: 'https://pdf.toolvines.com' },
      }),
    );
    expect(allowed.ok).toBe(true);

    const blocked = validateAiRequestOrigin(
      new Request('https://toolvines.com/api/ai/process', {
        method: 'POST',
        headers: { origin: 'https://evil-scraper.example' },
      }),
    );
    expect(blocked.ok).toBe(false);

    const ipFromCloudFront = resolveClientIp(
      new Request('https://toolvines.com/api/ai/process', {
        headers: {
          'cloudfront-viewer-address': '203.0.113.42:51923',
          'x-forwarded-for': '198.51.100.99',
        },
      }),
    );
    expect(ipFromCloudFront).toBe('203.0.113.42');
  });

  test('GET /api/ai/status reads remaining quota without calling incr or LLM providers', async () => {
    vi.spyOn(redisClient, 'incr');
    vi.spyOn(redisClient, 'get').mockResolvedValue('3');

    const req = new Request('https://toolvines.com/api/ai/status', {
      method: 'GET',
      headers: { origin: 'https://toolvines.com', 'cloudfront-viewer-address': '203.0.113.88:1234' },
    });
    const res = await getAiStatus(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.quota.remaining).toBe(17);
    expect(redisClient.incr).not.toHaveBeenCalled();

    const readStatus = await getAiRateLimitStatus('203.0.113.88');
    expect(readStatus.remaining).toBe(17);
  });

  test('POST /api/ai/process forwards options & messages to orchestrator and rejects unknown tools', async () => {
    const processSpy = vi.spyOn(aiService, 'processRequest').mockResolvedValue({
      success: true,
      provider: 'bedrock',
      providerType: 'bedrock',
      model: 'in.anthropic.claude-haiku-4-5-20251001-v1:0',
      cached: false,
      data: 'SELECT * FROM invoices LIMIT 10;',
    });
    vi.spyOn(redisClient, 'incr').mockResolvedValue(1);
    vi.spyOn(redisClient, 'expire').mockResolvedValue(true);

    const invalidReq = new Request('https://toolvines.com/api/ai/process', {
      method: 'POST',
      headers: { origin: 'https://toolvines.com', 'content-type': 'application/json' },
      body: JSON.stringify({ tool: 'biodata-maker', prompt: 'hello' }),
    });
    const invalidRes = await postAiProcess(invalidReq);
    expect(invalidRes.status).toBe(400);

    const validReq = new Request('https://toolvines.com/api/ai/process', {
      method: 'POST',
      headers: {
        origin: 'https://toolvines.com',
        'content-type': 'application/json',
        'cloudfront-viewer-address': '198.51.100.7:443',
      },
      body: JSON.stringify({
        tool: 'sql-query-generator',
        prompt: 'Add limit 10',
        mode: 'chat',
        options: { sqlDialect: 'BigQuery' },
        messages: [
          { role: 'user', content: 'List invoices' },
          { role: 'assistant', content: 'SELECT * FROM invoices;' },
          { role: 'user', content: 'Add limit 10' },
        ],
      }),
    });
    const res = await postAiProcess(validReq);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.providerType).toBe('bedrock');
    expect(processSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        tool: 'sql-query-generator',
        mode: 'chat',
        options: { sqlDialect: 'BigQuery' },
        messages: expect.arrayContaining([expect.objectContaining({ content: 'List invoices' })]),
      }),
    );
  });

  test('POST /api/ai/stream emits SSE meta, delta, and done events cleanly', async () => {
    vi.spyOn(redisClient, 'incr').mockResolvedValue(1);
    vi.spyOn(redisClient, 'expire').mockResolvedValue(true);
    vi.spyOn(aiService, 'streamRequest').mockImplementation(async function* () {
      yield {
        type: 'meta',
        provider: 'bedrock',
        providerType: 'bedrock',
        model: 'apac.amazon.nova-lite-v1:0',
        cached: false,
      };
      yield { type: 'delta', text: 'First ' };
      yield { type: 'delta', text: 'chunk' };
      yield {
        type: 'done',
        text: 'First chunk',
        provider: 'bedrock',
        providerType: 'bedrock',
        model: 'apac.amazon.nova-lite-v1:0',
        cached: false,
      };
    });

    const req = new Request('https://toolvines.com/api/ai/stream', {
      method: 'POST',
      headers: {
        origin: 'https://toolvines.com',
        'content-type': 'application/json',
        'cloudfront-viewer-address': '198.51.100.9:443',
      },
      body: JSON.stringify({ tool: 'ai-text-summarizer', prompt: 'Summarize this text.' }),
    });
    const res = await postAiStream(req);
    expect(res.headers.get('content-type')).toContain('text/event-stream');
    const sseText = await res.text();
    expect(sseText).toContain('event: meta');
    expect(sseText).toContain('event: delta');
    expect(sseText).toContain('First ');
    expect(sseText).toContain('event: done');
  });

  test('splitTextIntoFormattingChunks splits long multi-page PDF OCR text cleanly without dropping content', () => {
    const paragraphs = Array.from({ length: 10 }, (_, idx) => `Paragraph ${idx + 1}: ` + 'A'.repeat(1800));
    const fullText = paragraphs.join('\n\n');
    const chunks = splitTextIntoFormattingChunks(fullText, 5500);

    expect(chunks.length).toBeGreaterThanOrEqual(4);
    expect(chunks.join('\n\n')).toBe(fullText);
  });

  test('a throttled Bedrock attempt is reported as unbilled; a server error is not', async () => {
    const throttled = Object.assign(new Error('Rate exceeded'), { name: 'ThrottlingException', $metadata: { httpStatusCode: 429 } });
    const serverError = Object.assign(new Error('Internal'), { name: 'InternalServerException', $metadata: { httpStatusCode: 500 } });
    const mockSend = vi.fn()
      .mockRejectedValueOnce(throttled)
      .mockRejectedValueOnce(serverError);
    const settle = vi.fn().mockResolvedValue(undefined);
    const provider = new BedrockProvider(5000, { send: mockSend } as any);
    await expect(provider.invokeConverse({
      modelId: 'apac.amazon.nova-micro-v1:0',
      fallbackModelId: 'apac.amazon.nova-lite-v1:0',
      admit: vi.fn().mockResolvedValue(true),
      settle,
      systemPrompt: 'x',
      messages: [{ role: 'user', content: 'hello' }],
      maxTokens: 100,
      temperature: 0,
    })).rejects.toThrow();
    expect(settle.mock.calls.map(([outcome]) => outcome.kind)).toEqual(['rejected', 'unknown']);
  });

  test('isBedrockConfigured detects explicit enablement cleanly', () => {
    vi.stubEnv('AWS_BEDROCK_ENABLED', '');
    vi.stubEnv('BEDROCK_ENABLED', '');
    // Keep the result independent of credentials present on the test machine.
    vi.stubEnv('AWS_ACCESS_KEY_ID', '');
    vi.stubEnv('AWS_SECRET_ACCESS_KEY', '');
    vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', '');
    vi.stubEnv('AWS_EXECUTION_ENV', '');
    vi.stubEnv('ECS_CONTAINER_METADATA_URI', '');
    vi.stubEnv('ECS_CONTAINER_METADATA_URI_V4', '');
    vi.stubEnv('AWS_WEB_IDENTITY_TOKEN_FILE', '');
    expect(isBedrockConfigured()).toBe(false);
    vi.stubEnv('AWS_BEDROCK_ENABLED', 'true');
    expect(isBedrockConfigured()).toBe(true);
    vi.unstubAllEnvs();
  });

  test('AiMarkdown renders Markdown pipe tables into HTML tables', () => {
    const mdTable = [
      '| Task | Owner | Priority | Timeline |',
      '| :--- | :--- | :--- | :--- |',
      '| Migrate AI to Bedrock | Shyam | High | Today |',
    ].join('\n');

    const { container } = render(<AiMarkdown text={mdTable} />);
    const table = container.querySelector('table');
    expect(table).not.toBeNull();
    expect(container.querySelectorAll('th').length).toBe(4);
    expect(container.textContent).toContain('Migrate AI to Bedrock');
  });

  test('POST /api/ai/process answers 503 with a reason when the AI gives nothing back', async () => {
    vi.spyOn(aiService, 'processRequest').mockResolvedValue({ success: false, cached: false, message: 'Try later.' });
    vi.spyOn(redisClient, 'incr').mockResolvedValue(1);
    vi.spyOn(redisClient, 'expire').mockResolvedValue(true);

    const res = await postAiProcess(
      new Request('https://toolvines.com/api/ai/process', {
        method: 'POST',
        headers: {
          origin: 'https://toolvines.com',
          'content-type': 'application/json',
          'cloudfront-viewer-address': '198.51.100.77:443',
        },
        body: JSON.stringify({ tool: 'sql-query-generator', prompt: 'Top customers' }),
      }),
    );
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ success: false, message: 'Try later.' });
  });

  test('checkAiRateLimit enforces quota after 20 requests cleanly', async () => {
    vi.spyOn(redisClient, 'incr').mockRejectedValue(new Error('offline'));
    const ip = '198.51.100.200';
    for (let i = 0; i < 20; i++) {
      const r = await checkAiRateLimit(ip);
      expect(r.allowed).toBe(true);
    }
    const over = await checkAiRateLimit(ip);
    expect(over.allowed).toBe(false);
  });

  test('BedrockProvider caches Marketplace billing denial cooldown to skip immediate retries cleanly', async () => {
    resetBedrockModelCooldownsForTests();
    const billingErr = Object.assign(
      new Error('Model access is denied due to INVALID_PAYMENT_INSTRUMENT'),
      { name: 'AccessDeniedException' },
    );
    const mockSend = vi
      .fn()
      .mockRejectedValueOnce(billingErr)
      .mockResolvedValueOnce({
        output: { message: { content: [{ text: 'First via Nova Pro' }] } },
        usage: { inputTokens: 10, outputTokens: 5 },
      })
      .mockResolvedValueOnce({
        output: { message: { content: [{ text: 'Second direct via Nova Pro' }] } },
        usage: { inputTokens: 10, outputTokens: 5 },
      });

    const provider = new BedrockProvider(5000, { send: mockSend } as any);
    const r1 = await provider.invokeConverse({
      modelId: 'in.anthropic.claude-haiku-4-5-20251001-v1:0',
      fallbackModelId: 'apac.amazon.nova-pro-v1:0',
      systemPrompt: 'SQL expert',
      messages: [{ role: 'user', content: 'Test 1' }],
      maxTokens: 100,
      temperature: 0.2,
    });
    expect(r1.modelId).toBe('apac.amazon.nova-pro-v1:0');
    expect(mockSend).toHaveBeenCalledTimes(2);

    const r2 = await provider.invokeConverse({
      modelId: 'in.anthropic.claude-haiku-4-5-20251001-v1:0',
      fallbackModelId: 'apac.amazon.nova-pro-v1:0',
      systemPrompt: 'SQL expert',
      messages: [{ role: 'user', content: 'Test 2' }],
      maxTokens: 100,
      temperature: 0.2,
    });
    expect(r2.modelId).toBe('apac.amazon.nova-pro-v1:0');
    expect(mockSend).toHaveBeenCalledTimes(3);
    resetBedrockModelCooldownsForTests();
  });
});
