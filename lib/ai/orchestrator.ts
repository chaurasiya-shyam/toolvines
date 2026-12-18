import { redisClient } from './redis';
import {
  dynamoGetCache,
  dynamoSetCache,
  isDynamoAiStateConfigured,
} from './dynamodb-store';
import { BedrockProvider, isBedrockConfigured } from './providers/bedrock-provider';
import { GeminiProvider } from './providers/gemini-provider';
import { GroqProvider } from './providers/groq-provider';
import {
  AIResponse,
  logStructured,
  type AiChatMessage,
  type AiGenerateOptions,
  type AiProviderType,
} from './types';
import { sha256 } from './rate-limiter-service';
import { generateHeuristicFallback } from './heuristics';
import {
  BEDROCK_TIER_PROFILES,
  REQUIREMENT_PARSER_TOOL_CONFIG,
  getAiTaskSpec,
} from './task-specs';
import {
  COMMUNITY_DAILY_POOL_FULL_MESSAGE,
  checkGlobalAiBudget,
  estimateCostMicroUsd,
  reconcileGlobalAiSpend,
  tryReserveGlobalAiBudget,
} from './cost-guard';

const CACHE_TTL_SECONDS = 24 * 60 * 60; // 24 hours

export function normalizePrompt(prompt: string): string {
  if (!prompt) return '';
  return prompt.trim().replace(/\s+/g, ' ').toLowerCase();
}

function canonicalizeOptions(options?: AiGenerateOptions): string {
  if (!options) return '';
  const entries = Object.entries(options)
    .filter(([, value]) => value !== undefined && value !== '')
    .sort(([a], [b]) => a.localeCompare(b));
  if (entries.length === 0) return '';
  return JSON.stringify(Object.fromEntries(entries));
}

export async function generateCacheKey(
  tool: string,
  prompt: string,
  options?: AiGenerateOptions,
): Promise<string> {
  const normalized = normalizePrompt(prompt);
  const spec = getAiTaskSpec(tool);
  const optsPart = canonicalizeOptions(options);
  const payload = optsPart
    ? `${tool}:${spec.tier}:${optsPart}:${normalized}`
    : `${tool}:${normalized}`;
  const hash = await sha256(payload);
  return `ai_cache:${hash}`;
}

export interface ProcessAiRequestInput {
  tool: string;
  prompt: string;
  messages?: AiChatMessage[];
  initialDraft?: string;
  options?: AiGenerateOptions;
  mode?: 'generate' | 'chat' | 'json';
}

export type StreamChunkEvent =
  | { type: 'meta'; provider: string; providerType: AiProviderType; model?: string; cached: boolean; budgetShieldActive?: boolean }
  | { type: 'delta'; text: string }
  | { type: 'done'; text: string; provider: string; providerType: AiProviderType; model?: string; cached: boolean; budgetShieldActive?: boolean; usage?: { inputTokens: number; outputTokens: number } }
  | { type: 'error'; message: string };

function buildConversationMessages(
  prompt: string,
  messages?: AiChatMessage[],
  initialDraft?: string,
): AiChatMessage[] {
  const MAX_TOTAL_CHARS = 20000;
  const result: AiChatMessage[] = [];
  let remainingChars = MAX_TOTAL_CHARS;

  if (initialDraft && initialDraft.trim()) {
    const draftSlice = initialDraft.trim().slice(0, 6000);
    remainingChars -= draftSlice.length;
    result.push({
      role: 'user',
      content: `Current draft to reference or refine:\n\n${draftSlice}`,
    });
    result.push({
      role: 'assistant',
      content: 'Understood. I have the draft ready for your edits or follow-up questions.',
    });
  }

  if (messages && messages.length > 0) {
    const capped = messages.slice(-10);
    const chosen: AiChatMessage[] = [];
    for (let i = capped.length - 1; i >= 0; i--) {
      const content = (capped[i].content || '').trim().slice(0, 6000);
      if (!content) continue;
      if (content.length <= remainingChars || chosen.length === 0) {
        const sliced = content.slice(0, Math.max(200, remainingChars));
        remainingChars -= sliced.length;
        chosen.unshift({ role: capped[i].role, content: sliced });
      } else {
        break;
      }
    }
    result.push(...chosen);
  } else if (prompt.trim()) {
    result.push({ role: 'user', content: prompt.trim().slice(0, remainingChars) });
  }

  return result;
}

function flattenMessagesForSingleTurn(messages: AiChatMessage[], fallbackPrompt: string): string {
  if (messages.length <= 1) {
    return messages[0]?.content || fallbackPrompt;
  }
  return messages
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}:\n${m.content}`)
    .join('\n\n');
}

export class AIServiceOrchestrator {
  private bedrockProvider: BedrockProvider;
  private geminiProvider: GeminiProvider;
  private groqProvider: GroqProvider;
  private bedrockAvailable: boolean;
  private geminiAvailable: boolean;
  private groqAvailable: boolean;

  constructor() {
    this.bedrockProvider = new BedrockProvider();
    this.geminiProvider = new GeminiProvider();
    this.groqProvider = new GroqProvider();

    this.bedrockAvailable = isBedrockConfigured();
    this.geminiAvailable = !!(process.env.GEMINI_API_KEY || '').trim();
    this.groqAvailable = !!(process.env.GROQ_API_KEY || '').trim();
  }

  private refreshAvailability() {
    this.bedrockAvailable = isBedrockConfigured();
    this.geminiAvailable = !!(process.env.GEMINI_API_KEY || '').trim();
    this.groqAvailable = !!(process.env.GROQ_API_KEY || '').trim();
  }

  getActiveProviderSummary() {
    this.refreshAvailability();
    const primary: AiProviderType = this.bedrockAvailable
      ? 'bedrock'
      : this.geminiAvailable
        ? 'gemini'
        : this.groqAvailable
          ? 'groq'
          : 'heuristic';

    return {
      configured: this.bedrockAvailable || this.geminiAvailable || this.groqAvailable,
      primaryProvider: primary,
      bedrockEnabled: this.bedrockAvailable,
      geminiEnabled: this.geminiAvailable,
      groqEnabled: this.groqAvailable,
    };
  }

  /**
   * Checks cache before quota deduction so repeated identical queries cost zero credits.
   */
  async peekCache(input: ProcessAiRequestInput): Promise<AIResponse | null> {
    const cleanTool = (input.tool || '').trim();
    const cleanPrompt = (input.prompt || '').trim();
    if (!cleanTool || !cleanPrompt) return null;
    const isMultiTurn = Boolean(input.messages && input.messages.length > 0);
    const spec = getAiTaskSpec(cleanTool);
    if (!spec.cacheable || isMultiTurn || input.initialDraft) return null;

    try {
      const boundedPrompt = cleanPrompt.slice(0, spec.maxInputChars);
      const cacheKey = await generateCacheKey(cleanTool, boundedPrompt, input.options);
      const cachedData = await this.getFromCache(cacheKey);
      if (!cachedData) return null;
      const parsed = JSON.parse(cachedData);
      if (parsed && typeof parsed === 'object' && 'data' in parsed && 'provider' in parsed) {
        return {
          success: true,
          provider: parsed.provider,
          providerType: parsed.providerType,
          model: parsed.model,
          cached: true,
          data: parsed.data,
          ...(parsed.structuredData ? { structuredData: parsed.structuredData } : {}),
        };
      }
    } catch {
      return null;
    }
    return null;
  }

  /**
   * Backwards-compatible entrypoint preserving exact shape expected by legacy callers & unit tests.
   */
  async process(tool: string, prompt: string): Promise<AIResponse> {
    return this.processRequest({ tool, prompt });
  }

  async processRequest(input: ProcessAiRequestInput): Promise<AIResponse> {
    const startTime = Date.now();
    const cleanTool = (input.tool || '').trim();
    const cleanPrompt = (input.prompt || '').trim();
    const conversationMessages = buildConversationMessages(
      cleanPrompt,
      input.messages,
      input.initialDraft,
    );

    if (!cleanTool || (!cleanPrompt && conversationMessages.length === 0)) {
      return {
        success: false,
        cached: false,
        message: 'Invalid input: Tool name and prompt are required.',
      };
    }

    this.refreshAvailability();
    const spec = getAiTaskSpec(cleanTool);
    const boundedPrompt = cleanPrompt.slice(0, spec.maxInputChars);
    const systemPrompt = spec.buildSystemPrompt(input.options);
    const isMultiTurn = Boolean(input.messages && input.messages.length > 0);
    const canUseCache = spec.cacheable && !isMultiTurn && !input.initialDraft;

    // 1. Instant fallback if no LLM provider is configured
    if (!this.bedrockAvailable && !this.geminiAvailable && !this.groqAvailable) {
      const heuristicData = generateHeuristicFallback(cleanTool, boundedPrompt || conversationMessages.at(-1)?.content || '');
      return {
        success: true,
        provider: 'heuristic_engine',
        providerType: 'heuristic',
        cached: false,
        data: heuristicData,
      };
    }

    // 2. Check cache only for deterministic, non-PII, single-turn tasks
    let cacheKey = '';
    if (canUseCache) {
      try {
        cacheKey = await generateCacheKey(cleanTool, boundedPrompt, input.options);
        const cachedData = await this.getFromCache(cacheKey);
        if (cachedData) {
          const parsed = JSON.parse(cachedData);
          if (parsed && typeof parsed === 'object' && 'data' in parsed && 'provider' in parsed) {
            logStructured({
              timestamp: new Date().toISOString(),
              level: 'INFO',
              event: 'cache_hit',
              tool: cleanTool,
              provider: parsed.provider,
              model: parsed.model,
              cached: true,
              durationMs: Date.now() - startTime,
            });

            return {
              success: true,
              provider: parsed.provider,
              providerType: parsed.providerType,
              model: parsed.model,
              cached: true,
              data: parsed.data,
              ...(parsed.structuredData ? { structuredData: parsed.structuredData } : {}),
            };
          }
        }
      } catch (err: unknown) {
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'WARN',
          event: 'cache_check_failed',
          tool: cleanTool,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    const hasCloudProvider = this.bedrockAvailable || this.geminiAvailable || this.groqAvailable;
    if (!hasCloudProvider) {
      const heuristicData = generateHeuristicFallback(
        cleanTool,
        boundedPrompt || conversationMessages.at(-1)?.content || '',
      );
      return {
        success: true,
        provider: 'heuristic_engine',
        providerType: 'heuristic',
        cached: false,
        data: heuristicData,
      };
    }

    // 2b. Atomically reserve worst-case budget BEFORE calling any billable LLM API
    const plannedProvider = this.bedrockAvailable ? 'bedrock' : this.geminiAvailable ? 'gemini' : 'groq';
    const plannedModel = this.bedrockAvailable ? BEDROCK_TIER_PROFILES[spec.tier].primary : plannedProvider;
    const totalInputChars = conversationMessages.reduce((acc, m) => acc + m.content.length, 0) || boundedPrompt.length;
    const budgetReservation = await tryReserveGlobalAiBudget({
      tool: cleanTool,
      provider: plannedProvider,
      model: plannedModel,
      inputChars: totalInputChars,
      maxOutputTokens: spec.maxTokens,
    });
    if (!budgetReservation.allowed) {
      logStructured({
        timestamp: new Date().toISOString(),
        level: 'WARN',
        event: 'global_ai_budget_circuit_open',
        tool: cleanTool,
        costMicroUsd: budgetReservation.spentMicroUsd,
      });
      const heuristicData = generateHeuristicFallback(
        cleanTool,
        boundedPrompt || conversationMessages.at(-1)?.content || '',
      );
      return {
        success: true,
        provider: 'heuristic_engine',
        providerType: 'heuristic',
        cached: false,
        budgetShieldActive: true,
        message: COMMUNITY_DAILY_POOL_FULL_MESSAGE,
        data: heuristicData,
      };
    }

    // 3. Primary provider: Amazon Bedrock (Converse API with tier routing & structured tool-use)
    if (this.bedrockAvailable) {
      const tierProfile = BEDROCK_TIER_PROFILES[spec.tier];
      try {
        const bedrockResult = await this.bedrockProvider.invokeConverse({
          modelId: tierProfile.primary,
          fallbackModelId: tierProfile.fallback,
          systemPrompt,
          messages: conversationMessages,
          maxTokens: spec.maxTokens,
          temperature: spec.temperature,
          structuredTool:
            cleanTool === 'requirement-parser' || input.mode === 'json'
              ? REQUIREMENT_PARSER_TOOL_CONFIG
              : undefined,
        });

        const costMicroUsd = await reconcileGlobalAiSpend({
          tool: cleanTool,
          dateStr: budgetReservation.dateStr,
          reservedMicroUsd: budgetReservation.reservedMicroUsd,
          provider: 'bedrock',
          model: bedrockResult.modelId,
          inputTokens: bedrockResult.usage?.inputTokens,
          outputTokens: bedrockResult.usage?.outputTokens,
        });

        logStructured({
          timestamp: new Date().toISOString(),
          level: 'INFO',
          event: 'request_success',
          tool: cleanTool,
          provider: 'bedrock',
          model: bedrockResult.modelId,
          cached: false,
          durationMs: Date.now() - startTime,
          inputTokens: bedrockResult.usage?.inputTokens,
          outputTokens: bedrockResult.usage?.outputTokens,
          costMicroUsd,
        });

        if (cacheKey) {
          this.saveToCache(
            cacheKey,
            'bedrock',
            bedrockResult.text,
            'bedrock',
            bedrockResult.modelId,
            bedrockResult.structuredJson,
          ).catch(() => {});
        }

        return {
          success: true,
          provider: 'bedrock',
          providerType: 'bedrock',
          model: bedrockResult.modelId,
          cached: false,
          data: bedrockResult.text,
          ...(bedrockResult.structuredJson ? { structuredData: bedrockResult.structuredJson } : {}),
          usage: bedrockResult.usage,
        };
      } catch (bedrockError: unknown) {
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'WARN',
          event: 'primary_provider_failed',
          tool: cleanTool,
          provider: 'bedrock',
          durationMs: Date.now() - startTime,
          error: bedrockError instanceof Error ? bedrockError.message : String(bedrockError),
        });
      }
    }

    // 4. Secondary fallback chain: Gemini -> Groq -> Heuristic Engine
    const flattenedPrompt = flattenMessagesForSingleTurn(conversationMessages, boundedPrompt);

    if (this.geminiAvailable) {
      try {
        const geminiResult = await this.geminiProvider.generate(flattenedPrompt, systemPrompt);
        await reconcileGlobalAiSpend({
          tool: cleanTool,
          dateStr: budgetReservation.dateStr,
          reservedMicroUsd: budgetReservation.reservedMicroUsd,
          provider: 'gemini',
          model: 'gemini',
        });
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'INFO',
          event: 'request_success',
          tool: cleanTool,
          provider: 'gemini',
          cached: false,
          durationMs: Date.now() - startTime,
        });

        if (cacheKey) {
          this.saveToCache(cacheKey, 'gemini', geminiResult, 'gemini').catch(() => {});
        }

        return {
          success: true,
          provider: 'gemini',
          cached: false,
          data: geminiResult,
        };
      } catch (geminiError: unknown) {
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'WARN',
          event: 'primary_provider_failed',
          tool: cleanTool,
          provider: 'gemini',
          durationMs: Date.now() - startTime,
          error: geminiError instanceof Error ? geminiError.message : String(geminiError),
        });
      }
    }

    if (this.groqAvailable) {
      try {
        const groqResult = await this.groqProvider.generate(flattenedPrompt, systemPrompt);
        await reconcileGlobalAiSpend({
          tool: cleanTool,
          dateStr: budgetReservation.dateStr,
          reservedMicroUsd: budgetReservation.reservedMicroUsd,
          provider: 'groq',
          model: 'groq',
        });
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'INFO',
          event: 'fallback_success',
          tool: cleanTool,
          provider: 'groq',
          cached: false,
          durationMs: Date.now() - startTime,
        });

        if (cacheKey) {
          this.saveToCache(cacheKey, 'groq', groqResult, 'groq').catch(() => {});
        }

        return {
          success: true,
          provider: 'groq',
          cached: false,
          data: groqResult,
        };
      } catch (groqError: unknown) {
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'WARN',
          event: 'all_external_providers_failed_activating_heuristic',
          tool: cleanTool,
          error: groqError instanceof Error ? groqError.message : String(groqError),
        });
      }
    }

    // Release unused budget reservation cleanly when all upstream providers failed
    await reconcileGlobalAiSpend({
      tool: cleanTool,
      dateStr: budgetReservation.dateStr,
      reservedMicroUsd: budgetReservation.reservedMicroUsd,
      provider: plannedProvider,
      failed: true,
    });

    const heuristicData = generateHeuristicFallback(
      cleanTool,
      boundedPrompt || conversationMessages.at(-1)?.content || '',
    );
    return {
      success: true,
      provider: 'heuristic_engine',
      providerType: 'heuristic',
      cached: false,
      data: heuristicData,
    };
  }

  /**
   * Streams tokens cleanly from Amazon Bedrock ConverseStream, falling back to non-streaming providers/heuristics.
   */
  async *streamRequest(input: ProcessAiRequestInput): AsyncGenerator<StreamChunkEvent> {
    const cleanTool = (input.tool || '').trim();
    const cleanPrompt = (input.prompt || '').trim();
    const conversationMessages = buildConversationMessages(
      cleanPrompt,
      input.messages,
      input.initialDraft,
    );

    if (!cleanTool || (!cleanPrompt && conversationMessages.length === 0)) {
      yield { type: 'error', message: 'Invalid input: Tool name and prompt are required.' };
      return;
    }

    this.refreshAvailability();
    const spec = getAiTaskSpec(cleanTool);
    const boundedPrompt = cleanPrompt.slice(0, spec.maxInputChars);
    const systemPrompt = spec.buildSystemPrompt(input.options);
    const isMultiTurn = Boolean(input.messages && input.messages.length > 0);
    const canUseCache = spec.cacheable && !isMultiTurn && !input.initialDraft;

    // 1. Check cache first — cached hit returns instantly without streaming from Bedrock
    let cacheKey = '';
    if (canUseCache) {
      try {
        cacheKey = await generateCacheKey(cleanTool, boundedPrompt, input.options);
        const cachedData = await this.getFromCache(cacheKey);
        if (cachedData) {
          const parsed = JSON.parse(cachedData);
          if (parsed && typeof parsed === 'object' && typeof parsed.data === 'string') {
            const provider = parsed.provider || 'bedrock';
            const providerType: AiProviderType = parsed.providerType || 'bedrock';
            yield { type: 'meta', provider, providerType, model: parsed.model, cached: true };
            yield { type: 'delta', text: parsed.data };
            yield {
              type: 'done',
              text: parsed.data,
              provider,
              providerType,
              model: parsed.model,
              cached: true,
            };
            return;
          }
        }
      } catch {
        // Ignore cache error and continue to live generation
      }
    }

    // 1b. Global daily budget circuit breaker before streaming Bedrock
    const globalBudget = await checkGlobalAiBudget();
    if (globalBudget.exceeded) {
      const heuristicData = generateHeuristicFallback(
        cleanTool,
        boundedPrompt || conversationMessages.at(-1)?.content || '',
      );
      yield {
        type: 'meta',
        provider: 'heuristic_engine',
        providerType: 'heuristic',
        cached: false,
        budgetShieldActive: true,
      };
      if (heuristicData) yield { type: 'delta', text: heuristicData };
      yield {
        type: 'done',
        text: heuristicData,
        provider: 'heuristic_engine',
        providerType: 'heuristic',
        cached: false,
        budgetShieldActive: true,
      };
      return;
    }

    // 2. Real token streaming via Amazon Bedrock ConverseStream
    let bedrockAttempted = false;
    if (this.bedrockAvailable) {
      bedrockAttempted = true;
      const tierProfile = BEDROCK_TIER_PROFILES[spec.tier];
      const streamInputChars = conversationMessages.reduce((acc, m) => acc + m.content.length, 0) || boundedPrompt.length;
      const streamReservation = await tryReserveGlobalAiBudget({
        tool: cleanTool,
        provider: 'bedrock',
        model: tierProfile.primary,
        inputChars: streamInputChars,
        maxOutputTokens: spec.maxTokens,
      });

      if (!streamReservation.allowed) {
        const heuristicData = generateHeuristicFallback(
          cleanTool,
          boundedPrompt || conversationMessages.at(-1)?.content || '',
        );
        yield {
          type: 'meta',
          provider: 'heuristic_engine',
          providerType: 'heuristic',
          cached: false,
          budgetShieldActive: true,
        };
        if (heuristicData) yield { type: 'delta', text: heuristicData };
        yield {
          type: 'done',
          text: heuristicData,
          provider: 'heuristic_engine',
          providerType: 'heuristic',
          cached: false,
          budgetShieldActive: true,
        };
        return;
      }

      try {
        let accumulated = '';
        let resolvedModel = tierProfile.primary;
        let usage: { inputTokens: number; outputTokens: number } | undefined;
        let emittedMeta = false;

        for await (const event of this.bedrockProvider.invokeConverseStream({
          modelId: tierProfile.primary,
          fallbackModelId: tierProfile.fallback,
          systemPrompt,
          messages: conversationMessages,
          maxTokens: spec.maxTokens,
          temperature: spec.temperature,
        })) {
          if (event.type === 'delta') {
            if (!emittedMeta) {
              emittedMeta = true;
              yield {
                type: 'meta',
                provider: 'bedrock',
                providerType: 'bedrock',
                model: tierProfile.primary,
                cached: false,
              };
            }
            accumulated += event.text;
            yield { type: 'delta', text: event.text };
          } else if (event.type === 'done') {
            resolvedModel = event.modelId;
            usage = event.usage;
          }
        }

        const costMicroUsd = await reconcileGlobalAiSpend({
          tool: cleanTool,
          dateStr: streamReservation.dateStr,
          reservedMicroUsd: streamReservation.reservedMicroUsd,
          provider: 'bedrock',
          model: resolvedModel,
          inputTokens: usage?.inputTokens,
          outputTokens: usage?.outputTokens,
        });

        logStructured({
          timestamp: new Date().toISOString(),
          level: 'INFO',
          event: 'stream_request_success',
          tool: cleanTool,
          provider: 'bedrock',
          model: resolvedModel,
          cached: false,
          inputTokens: usage?.inputTokens,
          outputTokens: usage?.outputTokens,
          costMicroUsd,
        });

        if (cacheKey && accumulated) {
          this.saveToCache(cacheKey, 'bedrock', accumulated, 'bedrock', resolvedModel).catch(() => {});
        }

        yield {
          type: 'done',
          text: accumulated.trim(),
          provider: 'bedrock',
          providerType: 'bedrock',
          model: resolvedModel,
          cached: false,
          usage,
        };
        return;
      } catch (err: unknown) {
        await reconcileGlobalAiSpend({
          tool: cleanTool,
          dateStr: streamReservation.dateStr,
          reservedMicroUsd: streamReservation.reservedMicroUsd,
          provider: 'bedrock',
          failed: true,
        });
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'WARN',
          event: 'bedrock_stream_failed_falling_back',
          tool: cleanTool,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    // 3. Fallback: never re-run Bedrock if streaming already failed; only try Gemini/Groq if configured, else heuristic
    if (bedrockAttempted && !this.geminiAvailable && !this.groqAvailable) {
      const heuristicData = generateHeuristicFallback(
        cleanTool,
        boundedPrompt || conversationMessages.at(-1)?.content || '',
      );
      yield {
        type: 'meta',
        provider: 'heuristic_engine',
        providerType: 'heuristic',
        cached: false,
      };
      if (heuristicData) {
        yield { type: 'delta', text: heuristicData };
      }
      yield {
        type: 'done',
        text: heuristicData,
        provider: 'heuristic_engine',
        providerType: 'heuristic',
        cached: false,
      };
      return;
    }

    const fallbackResult = await this.processRequest(input);
    const text = fallbackResult.data || '';
    const provider = fallbackResult.provider || 'heuristic_engine';
    const providerType: AiProviderType =
      fallbackResult.providerType ||
      (provider === 'gemini'
        ? 'gemini'
        : provider === 'groq'
          ? 'groq'
          : provider === 'bedrock'
            ? 'bedrock'
            : 'heuristic');

    yield {
      type: 'meta',
      provider,
      providerType,
      model: fallbackResult.model,
      cached: fallbackResult.cached,
      budgetShieldActive: fallbackResult.budgetShieldActive,
    };
    if (text) {
      yield { type: 'delta', text };
    }
    yield {
      type: 'done',
      text,
      provider,
      providerType,
      model: fallbackResult.model,
      cached: fallbackResult.cached,
      budgetShieldActive: fallbackResult.budgetShieldActive,
      usage: fallbackResult.usage,
    };
  }

  private async getFromCache(key: string): Promise<string | null> {
    if (isDynamoAiStateConfigured()) {
      return dynamoGetCache(key);
    }
    return redisClient.get(key);
  }

  private async saveToCache(
    key: string,
    provider: string,
    data: string,
    providerType?: AiProviderType,
    model?: string,
    structuredData?: Record<string, unknown>,
  ): Promise<void> {
    try {
      const cacheValue = JSON.stringify({
        provider,
        ...(providerType ? { providerType } : {}),
        ...(model ? { model } : {}),
        data,
        ...(structuredData ? { structuredData } : {}),
      });
      if (isDynamoAiStateConfigured()) {
        await dynamoSetCache(key, cacheValue, CACHE_TTL_SECONDS);
      } else {
        await redisClient.set(key, cacheValue, CACHE_TTL_SECONDS);
      }
    } catch (err: unknown) {
      logStructured({
        timestamp: new Date().toISOString(),
        level: 'WARN',
        event: 'cache_save_failed',
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
}

export const aiService = new AIServiceOrchestrator();
