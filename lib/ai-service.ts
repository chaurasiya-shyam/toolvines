/**
 * Unified AI client service.
 * Routes through /api/ai/process and /api/ai/stream (Amazon Bedrock primary -> Gemini/Groq -> Heuristic),
 * or directly to OpenAI if the user supplies their own BYOK key in settings.
 */

import type { AiChatMessage, AiGenerateOptions, AiProviderType } from '@/lib/ai/types';
import { splitTextIntoFormattingChunks } from '@/lib/ai/ocr-formatter';

export interface OpenAiCompletionParams {
  apiKey?: string;
  systemPrompt: string;
  userPrompt: string;
  messages?: { role: 'user' | 'assistant'; content: string }[];
  initialDraft?: string;
  options?: AiGenerateOptions;
  mode?: 'generate' | 'chat' | 'json';
  tone?: string;
  model?: string;
  temperature?: number;
  tool?: string;
}

export interface AiCallResult {
  text: string;
  provider: string;
  providerType: AiProviderType;
  model?: string;
  cached: boolean;
  quotaRemaining?: number;
  quotaLimit?: number;
  budgetShieldActive?: boolean;
  structuredData?: Record<string, unknown>;
}

export interface ServerAiStatus {
  ok: boolean;
  configured: boolean;
  primaryProvider: AiProviderType;
  bedrockEnabled?: boolean;
  budgetShieldActive?: boolean;
  nextResetAt?: string;
  message?: string;
  stateBackend?: string;
  region?: string;
  tiers?: { micro: string; lite: string; haiku: string };
  tierCredits?: { micro: number; lite: number; haiku: number };
  quota?: { allowed: boolean; limit: number; remaining: number; reset: number };
}

export function sanitizeErrorMessage(message: string): string {
  if (!message) return message;
  return message.replace(/sk-[a-zA-Z0-9-]{12,}/gi, 'sk-...[masked]');
}

export function formatAiProviderLabel(result: Pick<AiCallResult, 'provider' | 'providerType' | 'model' | 'cached'>): string {
  if (result.providerType === 'byok') {
    return `Your API Key (${result.model || 'gpt-4o-mini'})`;
  }
  if (result.providerType === 'heuristic' || result.provider === 'heuristic_engine') {
    return 'Offline Deterministic Engine';
  }
  const cacheSuffix = result.cached ? ' · Cached' : '';
  if (result.providerType === 'bedrock' || result.provider === 'bedrock') {
    const modelShort = result.model?.includes('claude-haiku')
      ? 'Claude Haiku 4.5'
      : result.model?.includes('nova-micro')
        ? 'Amazon Nova Micro'
        : result.model?.includes('nova-lite') || result.model?.includes('nova-2-lite')
          ? 'Amazon Nova Lite'
          : result.model?.includes('nova-pro')
            ? 'Amazon Nova Pro'
            : result.model || 'Bedrock';
    return `AWS Bedrock · ${modelShort}${cacheSuffix}`;
  }
  if (result.provider === 'gemini' || result.providerType === 'gemini') {
    return `Server AI · Gemini${cacheSuffix}`;
  }
  if (result.provider === 'groq' || result.providerType === 'groq') {
    return `Server AI · Groq${cacheSuffix}`;
  }
  return `Server AI (${result.provider})${cacheSuffix}`;
}

async function callByokOpenAi(params: OpenAiCompletionParams): Promise<AiCallResult> {
  const {
    apiKey,
    systemPrompt,
    userPrompt,
    tone,
    model = 'gpt-4o-mini',
    temperature = 0.7,
    messages,
  } = params;

  const chatMessages: { role: string; content: string }[] = [
    { role: 'system', content: systemPrompt },
  ];
  if (messages && messages.length > 0) {
    chatMessages.push(...messages);
    if (tone) {
      const last = chatMessages[chatMessages.length - 1];
      if (last.role === 'user') last.content += `\n\nDesired output tone: ${tone}`;
    }
  } else {
    chatMessages.push({
      role: 'user',
      content: userPrompt + (tone ? `\n\nDesired output tone: ${tone}` : ''),
    });
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, messages: chatMessages, temperature }),
  });

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error('We are experiencing high traffic right now. Please try again after some time.');
    }
    let message = `Request failed with status ${response.status}`;
    try {
      const errorText = await response.text();
      try {
        const errorData = JSON.parse(errorText);
        message = errorData?.error?.message || errorData?.error || errorText;
      } catch {
        if (errorText && errorText.trim().length < 200) {
          message = errorText.trim();
        }
      }
    } catch {}
    throw new Error(`OpenAI API Error: ${message}`);
  }

  const data = await response.json();
  return {
    text: data.choices?.[0]?.message?.content?.trim() || '',
    provider: 'byok-openai',
    providerType: 'byok',
    model,
    cached: false,
  };
}

function inferProviderType(provider?: string, declared?: AiProviderType): AiProviderType {
  if (declared) return declared;
  if (provider === 'bedrock') return 'bedrock';
  if (provider === 'gemini') return 'gemini';
  if (provider === 'groq') return 'groq';
  return 'heuristic';
}

export async function callAi(params: OpenAiCompletionParams): Promise<AiCallResult> {
  try {
    if (params.apiKey) {
      return await callByokOpenAi(params);
    }

    const mergedOptions: AiGenerateOptions | undefined =
      params.options || params.tone
        ? { ...(params.options || {}), ...(params.tone ? { tone: params.tone } : {}) }
        : undefined;

    const response = await fetch('/api/ai/process', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tool: params.tool || 'generic-ai',
        prompt: params.userPrompt,
        mode: params.mode || (params.messages?.length ? 'chat' : 'generate'),
        ...(mergedOptions ? { options: mergedOptions } : {}),
        ...(params.initialDraft ? { initialDraft: params.initialDraft } : {}),
        ...(params.messages && params.messages.length > 0
          ? { messages: params.messages as AiChatMessage[] }
          : {}),
      }),
    });

    if (!response.ok) {
      let message = `Request failed with status ${response.status}`;
      try {
        const errorData = await response.json();
        message = errorData?.message || errorData?.error || message;
      } catch {}
      if (response.status === 429 && !message.toLowerCase().includes('retry')) {
        const retryAfterRaw = response.headers.get('Retry-After');
        const retrySec = retryAfterRaw ? Number.parseInt(retryAfterRaw, 10) : 0;
        if (retrySec > 0 && retrySec <= 120) {
          message = `${message} (Please retry in ${retrySec}s)`;
        }
      }
      throw new Error(message);
    }

    const json = await response.json();
    const provider = json.provider || 'heuristic_engine';
    return {
      text: json.data || '',
      provider,
      providerType: inferProviderType(provider, json.providerType),
      model: json.model,
      cached: Boolean(json.cached),
      quotaRemaining: typeof json.quotaRemaining === 'number' ? json.quotaRemaining : undefined,
      quotaLimit: typeof json.quotaLimit === 'number' ? json.quotaLimit : undefined,
      budgetShieldActive: Boolean(json.budgetShieldActive),
      structuredData: json.structuredData,
    };
  } catch (error: unknown) {
    const raw = error instanceof Error ? error.message : 'AI generation failed.';
    throw new Error(sanitizeErrorMessage(raw));
  }
}

export async function callOpenAi(params: OpenAiCompletionParams): Promise<string> {
  const result = await callAi(params);
  return result.text;
}

export async function streamAi(
  params: OpenAiCompletionParams,
  handlers: {
    onDelta?: (partialText: string, delta: string) => void;
    onMeta?: (meta: {
      provider: string;
      providerType: AiProviderType;
      model?: string;
      cached: boolean;
      quotaRemaining?: number;
      quotaLimit?: number;
      budgetShieldActive?: boolean;
    }) => void;
  } = {},
): Promise<AiCallResult> {
  try {
    if (params.apiKey) {
      const byokResult = await callByokOpenAi(params);
      handlers.onMeta?.({
        provider: byokResult.provider,
        providerType: byokResult.providerType,
        model: byokResult.model,
        cached: false,
      });
      handlers.onDelta?.(byokResult.text, byokResult.text);
      return byokResult;
    }

    const mergedOptions: AiGenerateOptions | undefined =
      params.options || params.tone
        ? { ...(params.options || {}), ...(params.tone ? { tone: params.tone } : {}) }
        : undefined;

    const response = await fetch('/api/ai/stream', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tool: params.tool || 'generic-ai',
        prompt: params.userPrompt,
        mode: params.mode || (params.messages?.length ? 'chat' : 'generate'),
        ...(mergedOptions ? { options: mergedOptions } : {}),
        ...(params.initialDraft ? { initialDraft: params.initialDraft } : {}),
        ...(params.messages && params.messages.length > 0
          ? { messages: params.messages as AiChatMessage[] }
          : {}),
      }),
    });

    if (!response.ok) {
      let message = `Request failed with status ${response.status}`;
      try {
        const errorData = await response.json();
        message = errorData?.message || errorData?.error || message;
      } catch {}
      if (response.status === 429 && !message.toLowerCase().includes('retry')) {
        const retryAfterRaw = response.headers.get('Retry-After');
        const retrySec = retryAfterRaw ? Number.parseInt(retryAfterRaw, 10) : 0;
        if (retrySec > 0 && retrySec <= 120) {
          message = `${message} (Please retry in ${retrySec}s)`;
        }
      }
      throw new Error(message);
    }

    const contentType = response.headers.get('content-type') || '';
    if (!response.body || !contentType.includes('text/event-stream')) {
      const fallbackResult = await callAi(params);
      handlers.onMeta?.({
        provider: fallbackResult.provider,
        providerType: fallbackResult.providerType,
        model: fallbackResult.model,
        cached: fallbackResult.cached,
        quotaRemaining: fallbackResult.quotaRemaining,
      });
      handlers.onDelta?.(fallbackResult.text, fallbackResult.text);
      return fallbackResult;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let accumulated = '';
    let finalMeta: AiCallResult = {
      text: '',
      provider: 'bedrock',
      providerType: 'bedrock',
      cached: false,
    };

    const handleBlock = (block: string) => {
      let eventName = 'message';
      let dataLine = '';
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) eventName = line.slice(6).trim();
        else if (line.startsWith('data:')) dataLine += line.slice(5).trim();
      }
      if (!dataLine) return;
      const payload = JSON.parse(dataLine);

      if (eventName === 'meta') {
        finalMeta = {
          ...finalMeta,
          provider: payload.provider || finalMeta.provider,
          providerType: inferProviderType(payload.provider, payload.providerType),
          model: payload.model,
          cached: Boolean(payload.cached),
          quotaRemaining: typeof payload.quotaRemaining === 'number' ? payload.quotaRemaining : finalMeta.quotaRemaining,
          quotaLimit: typeof payload.quotaLimit === 'number' ? payload.quotaLimit : finalMeta.quotaLimit,
          budgetShieldActive:
            typeof payload.budgetShieldActive === 'boolean'
              ? payload.budgetShieldActive
              : finalMeta.budgetShieldActive,
        };
        handlers.onMeta?.(finalMeta);
      } else if (eventName === 'delta' && typeof payload.text === 'string') {
        accumulated += payload.text;
        handlers.onDelta?.(accumulated, payload.text);
      } else if (eventName === 'done') {
        const finalText = typeof payload.text === 'string' && payload.text.length > 0 ? payload.text : accumulated;
        finalMeta = {
          text: finalText,
          provider: payload.provider || finalMeta.provider,
          providerType: inferProviderType(payload.provider, payload.providerType),
          model: payload.model || finalMeta.model,
          cached: Boolean(payload.cached),
          quotaRemaining: typeof payload.quotaRemaining === 'number' ? payload.quotaRemaining : finalMeta.quotaRemaining,
          quotaLimit: typeof payload.quotaLimit === 'number' ? payload.quotaLimit : finalMeta.quotaLimit,
          budgetShieldActive:
            typeof payload.budgetShieldActive === 'boolean'
              ? payload.budgetShieldActive
              : finalMeta.budgetShieldActive,
        };
      } else if (eventName === 'error') {
        throw new Error(payload.message || 'Streaming AI generation failed.');
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (value) {
        buffer += decoder.decode(value, { stream: !done });
        let boundaryIdx: number;
        while ((boundaryIdx = buffer.indexOf('\n\n')) !== -1) {
          const block = buffer.slice(0, boundaryIdx).trim();
          buffer = buffer.slice(boundaryIdx + 2);
          if (block) handleBlock(block);
        }
      }
      if (done) {
        const remaining = buffer.trim();
        if (remaining) handleBlock(remaining);
        break;
      }
    }

    if (!finalMeta.text && accumulated) {
      finalMeta.text = accumulated.trim();
    }
    return finalMeta;
  } catch (error: unknown) {
    const raw = error instanceof Error ? error.message : 'Streaming AI generation failed.';
    throw new Error(sanitizeErrorMessage(raw));
  }
}

/**
 * Shared chunked AI formatter for multi-page extracted PDF / OCR text.
 * Formats large documents sequentially across paragraph chunks so trailing pages are never silently truncated.
 */
export async function formatExtractedTextChunked(
  rawText: string,
  options: {
    apiKey?: string;
    onProgress?: (currentChunk: number, totalChunks: number) => void;
  } = {},
): Promise<{
  formattedText: string;
  providerLabel: string;
  providerType: AiProviderType;
  chunksProcessed: number;
}> {
  const chunks = splitTextIntoFormattingChunks(rawText);
  if (chunks.length === 0) {
    return {
      formattedText: '',
      providerLabel: 'Offline Deterministic Engine',
      providerType: 'heuristic',
      chunksProcessed: 0,
    };
  }

  const formattedChunks: string[] = [];
  let lastResult: AiCallResult | null = null;

  for (let i = 0; i < chunks.length; i++) {
    options.onProgress?.(i + 1, chunks.length);
    const result = await callAi({
      apiKey: options.apiKey,
      tool: 'pdf-ocr-tool',
      mode: 'generate',
      systemPrompt:
        'Format the extracted text cleanly without rewriting or omitting content.',
      userPrompt: chunks[i],
    });
    lastResult = result;
    formattedChunks.push((result.text || chunks[i]).trim());
  }

  return {
    formattedText: formattedChunks.join('\n\n'),
    providerLabel: lastResult
      ? formatAiProviderLabel(lastResult)
      : 'Offline Deterministic Engine',
    providerType: lastResult?.providerType ?? 'heuristic',
    chunksProcessed: chunks.length,
  };
}

/**
 * Read-only check against GET /api/ai/status (does NOT consume quota or invoke LLMs).
 */
export async function fetchServerAiStatus(): Promise<ServerAiStatus | null> {
  try {
    const response = await fetch('/api/ai/status', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as ServerAiStatus;
  } catch {
    return null;
  }
}

export async function checkServerAiStatus(): Promise<boolean> {
  const status = await fetchServerAiStatus();
  return Boolean(status?.ok && status.configured);
}
