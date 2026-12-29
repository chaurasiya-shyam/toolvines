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
  type AiAttemptSettlement,
} from './types';
import { sha256 } from './rate-limiter-service';
import {
  BEDROCK_TIER_PROFILES,
  MAX_AI_MESSAGE_CHARS,
  MAX_AI_TOTAL_CONTEXT_CHARS,
  REQUIREMENT_PARSER_TOOL_CONFIG,
  getAiTaskSpec,
} from './task-specs';
import {
  COMMUNITY_DAILY_POOL_FULL_MESSAGE,
  reconcileGlobalAiSpend,
  tryReserveGlobalAiBudget,
} from './cost-guard';

const CACHE_TTL_SECONDS = 24 * 60 * 60; // 24 hours

/** Shown when every provider fails. We never invent an answer in place of a real one. */
export const AI_UNAVAILABLE_MESSAGE = 'The AI service did not answer. Please try again in a minute.';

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
  // Case and line breaks matter in code, so the prompt is kept as typed.
  const normalized = prompt.trim();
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
  | { type: 'meta'; provider: string; providerType: AiProviderType; model?: string; cached: boolean }
  | { type: 'delta'; text: string }
  | { type: 'done'; text: string; provider: string; providerType: AiProviderType; model?: string; cached: boolean; truncated?: boolean; usage?: { inputTokens: number; outputTokens: number } }
  | { type: 'error'; message: string };

function buildConversationMessages(
  prompt: string,
  messages?: AiChatMessage[],
  initialDraft?: string,
): AiChatMessage[] {
  const MAX_TOTAL_CHARS = MAX_AI_TOTAL_CONTEXT_CHARS;
  const result: AiChatMessage[] = [];
  let remainingChars = MAX_TOTAL_CHARS;

  if (initialDraft && initialDraft.trim()) {
    const draftSlice = initialDraft.trim().slice(0, MAX_AI_MESSAGE_CHARS);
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
      const content = (capped[i].content || '').trim().slice(0, MAX_AI_MESSAGE_CHARS);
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
    const primary: AiProviderType | 'none' = this.bedrockAvailable
      ? 'bedrock'
      : this.geminiAvailable
        ? 'gemini'
        : this.groqAvailable
          ? 'groq'
          : 'none';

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

  async processRequest(
    input: ProcessAiRequestInput,
    /** The streaming path has just tried Bedrock; do not pay for a second Bedrock attempt. */
    options: { skipBedrock?: boolean } = {},
  ): Promise<AIResponse> {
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

    // 1. Nothing to call
    if (!this.bedrockAvailable && !this.geminiAvailable && !this.groqAvailable) {
      return { success: false, cached: false, message: AI_UNAVAILABLE_MESSAGE };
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

    // Admit each real network attempt. Failed/ambiguous earlier attempts
    // retain their reserve; a fallback must acquire its own reservation.
    const totalInputBytes = new TextEncoder().encode(JSON.stringify({
      systemPrompt, messages: conversationMessages, boundedPrompt,
      ...(cleanTool === 'requirement-parser' || input.mode === 'json' ? { tool: REQUIREMENT_PARSER_TOOL_CONFIG } : {}),
    })).byteLength;
    let lastReservation: Awaited<ReturnType<typeof tryReserveGlobalAiBudget>> | undefined;
    let lastReservedModel: string | undefined;
    let budgetDenied = false;
    let budgetDeniedMessage = COMMUNITY_DAILY_POOL_FULL_MESSAGE;
    const admit = (provider: AiProviderType) => async (model: string) => {
      if (budgetDenied) return false;
      const reservation = await tryReserveGlobalAiBudget({ tool: cleanTool, provider, model,
        inputBytes: totalInputBytes, maxOutputTokens: spec.maxTokens });
      if (!reservation.allowed) {
        budgetDenied = true;
        // A budget-store outage must not tell users the daily pool is used up.
        budgetDeniedMessage = reservation.reason || COMMUNITY_DAILY_POOL_FULL_MESSAGE;
        return false;
      }
      lastReservation = reservation;
      lastReservedModel = model;
      heldReservations.set(model, reservation);
      return true;
    };
    // Settle each attempt as soon as its provider knows the outcome: release a
    // refused request, charge measured usage, keep anything ambiguous.
    const heldReservations = new Map<string, Awaited<ReturnType<typeof tryReserveGlobalAiBudget>>>();
    let lastSettledCostMicroUsd: number | undefined;
    const settle = (provider: AiProviderType): AiAttemptSettlement => async (outcome) => {
      const held = heldReservations.get(outcome.model);
      if (!held || outcome.kind === 'unknown') return;
      heldReservations.delete(outcome.model);
      lastSettledCostMicroUsd = await reconcileGlobalAiSpend({ tool: cleanTool, dateStr: held.dateStr,
        reservedMicroUsd: held.reservedMicroUsd, provider, model: outcome.model,
        ...(outcome.kind === 'rejected'
          ? { notBilled: true }
          : { inputTokens: outcome.inputTokens, outputTokens: outcome.outputTokens }) });
    };
    const budgetFailure = (): AIResponse => ({ success: false, cached: false, budgetShieldActive: true,
      message: budgetDeniedMessage });

    // 3. Primary provider: Amazon Bedrock (Converse API with tier routing & structured tool-use)
    if (this.bedrockAvailable && !options.skipBedrock) {
      const tierProfile = BEDROCK_TIER_PROFILES[spec.tier];
      try {
        const bedrockResult = await this.bedrockProvider.invokeConverse({
          modelId: tierProfile.primary,
          fallbackModelId: tierProfile.fallback,
          admit: admit('bedrock'),
          settle: settle('bedrock'),
          systemPrompt,
          messages: conversationMessages,
          maxTokens: spec.maxTokens,
          temperature: spec.temperature,
          structuredTool:
            cleanTool === 'requirement-parser' || input.mode === 'json'
              ? REQUIREMENT_PARSER_TOOL_CONFIG
              : undefined,
        });

        const reservation = lastReservation as Awaited<ReturnType<typeof tryReserveGlobalAiBudget>> | undefined;
        heldReservations.delete(bedrockResult.modelId);
        const costMicroUsd = reservation && lastReservedModel === bedrockResult.modelId
          ? await reconcileGlobalAiSpend({ tool: cleanTool, dateStr: reservation.dateStr,
              reservedMicroUsd: reservation.reservedMicroUsd, provider: 'bedrock', model: bedrockResult.modelId,
              inputTokens: bedrockResult.usage?.inputTokens, outputTokens: bedrockResult.usage?.outputTokens })
          : undefined;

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

    // 4. Secondary fallback chain: Gemini, then Groq
    const flattenedPrompt = flattenMessagesForSingleTurn(conversationMessages, boundedPrompt);

    if (budgetDenied) return budgetFailure();
    if (this.geminiAvailable) {
      try {
        lastSettledCostMicroUsd = undefined;
        const geminiResult = await this.geminiProvider.generate(flattenedPrompt, systemPrompt, spec.maxTokens,
          admit('gemini'), settle('gemini'));
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'INFO',
          event: 'request_success',
          tool: cleanTool,
          provider: 'gemini',
          cached: false,
          durationMs: Date.now() - startTime,
          costMicroUsd: lastSettledCostMicroUsd,
        });

        if (cacheKey) {
          this.saveToCache(cacheKey, 'gemini', geminiResult, 'gemini').catch(() => {});
        }

        return {
          success: true,
          provider: 'gemini',
          providerType: 'gemini',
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

    if (budgetDenied) return budgetFailure();
    if (this.groqAvailable) {
      try {
        lastSettledCostMicroUsd = undefined;
        const groqResult = await this.groqProvider.generate(flattenedPrompt, systemPrompt, spec.maxTokens,
          admit('groq'), settle('groq'));
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'INFO',
          event: 'fallback_success',
          tool: cleanTool,
          provider: 'groq',
          cached: false,
          durationMs: Date.now() - startTime,
          costMicroUsd: lastSettledCostMicroUsd,
        });

        if (cacheKey) {
          this.saveToCache(cacheKey, 'groq', groqResult, 'groq').catch(() => {});
        }

        return {
          success: true,
          provider: 'groq',
          providerType: 'groq',
          cached: false,
          data: groqResult,
        };
      } catch (groqError: unknown) {
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'WARN',
          event: 'all_providers_failed',
          tool: cleanTool,
          error: groqError instanceof Error ? groqError.message : String(groqError),
        });
      }
    }

    if (budgetDenied) return budgetFailure();
    // Every attempted reservation remains charged unless validated usage was received.
    return { success: false, cached: false, message: AI_UNAVAILABLE_MESSAGE };
  }

  /**
   * Streams tokens cleanly from Amazon Bedrock ConverseStream, falling back to the non-streaming providers.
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

    // 2. Real token streaming via Amazon Bedrock ConverseStream
    if (this.bedrockAvailable) {
      const tierProfile = BEDROCK_TIER_PROFILES[spec.tier];
      const streamInputBytes = new TextEncoder().encode(JSON.stringify({ systemPrompt, messages: conversationMessages, boundedPrompt })).byteLength;
      let lastReservation: Awaited<ReturnType<typeof tryReserveGlobalAiBudget>> | undefined;
      let lastReservedModel: string | undefined;
      let budgetDenied = false;
      let budgetDeniedMessage = COMMUNITY_DAILY_POOL_FULL_MESSAGE;
      const admitStream = async (model: string) => {
        if (budgetDenied) return false;
        const reservation = await tryReserveGlobalAiBudget({ tool: cleanTool, provider: 'bedrock', model,
          inputBytes: streamInputBytes, maxOutputTokens: spec.maxTokens });
        if (!reservation.allowed) {
          budgetDenied = true;
          budgetDeniedMessage = reservation.reason || COMMUNITY_DAILY_POOL_FULL_MESSAGE;
          return false;
        }
        lastReservation = reservation;
        lastReservedModel = model;
        streamHeld.set(model, reservation);
        return true;
      };
      const streamHeld = new Map<string, Awaited<ReturnType<typeof tryReserveGlobalAiBudget>>>();
      const settleStream: AiAttemptSettlement = async (outcome) => {
        const held = streamHeld.get(outcome.model);
        if (!held || outcome.kind !== 'rejected') return;
        streamHeld.delete(outcome.model);
        await reconcileGlobalAiSpend({ tool: cleanTool, dateStr: held.dateStr,
          reservedMicroUsd: held.reservedMicroUsd, provider: 'bedrock', model: outcome.model, notBilled: true });
      };

      let accumulated = '';
      try {
        let resolvedModel = tierProfile.primary;
        let usage: { inputTokens: number; outputTokens: number } | undefined;
        let truncated = false;
        let emittedMeta = false;

        for await (const event of this.bedrockProvider.invokeConverseStream({
          modelId: tierProfile.primary,
          fallbackModelId: tierProfile.fallback,
          admit: admitStream,
          settle: settleStream,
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
            truncated = Boolean(event.truncated);
          }
        }

        const reservation = lastReservation as Awaited<ReturnType<typeof tryReserveGlobalAiBudget>> | undefined;
        const costMicroUsd = reservation && lastReservedModel === resolvedModel
          ? await reconcileGlobalAiSpend({ tool: cleanTool, dateStr: reservation.dateStr,
              reservedMicroUsd: reservation.reservedMicroUsd, provider: 'bedrock', model: resolvedModel,
              inputTokens: usage?.inputTokens, outputTokens: usage?.outputTokens })
          : undefined;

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

        if (cacheKey && accumulated && !truncated) {
          this.saveToCache(cacheKey, 'bedrock', accumulated, 'bedrock', resolvedModel).catch(() => {});
        }

        yield {
          type: 'done',
          text: accumulated.trim(),
          provider: 'bedrock',
          providerType: 'bedrock',
          model: resolvedModel,
          cached: false,
          truncated,
          usage,
        };
        return;
      } catch (err: unknown) {
        if (budgetDenied) {
          yield { type: 'error', message: budgetDeniedMessage };
          return;
        }
        // Ambiguous stream failure conservatively retains its reservation.
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'WARN',
          event: 'bedrock_stream_failed_falling_back',
          tool: cleanTool,
          error: err instanceof Error ? err.message : String(err),
        });
        if (accumulated) {
          // Part of the answer is already on screen; a second provider would append a different one.
          yield { type: 'error', message: 'The answer stopped part way. Please try again.' };
          return;
        }
      }
    }

    // 3. Bedrock is not configured or has just failed: use another provider if there is one.
    if (!this.geminiAvailable && !this.groqAvailable) {
      yield { type: 'error', message: AI_UNAVAILABLE_MESSAGE };
      return;
    }

    const fallbackResult = await this.processRequest(input, { skipBedrock: this.bedrockAvailable });
    if (!fallbackResult.success || !fallbackResult.data) {
      yield { type: 'error', message: fallbackResult.message ?? AI_UNAVAILABLE_MESSAGE };
      return;
    }
    const text = fallbackResult.data;
    const providerType: AiProviderType = fallbackResult.providerType ?? 'gemini';
    const provider = fallbackResult.provider ?? providerType;

    yield {
      type: 'meta',
      provider,
      providerType,
      model: fallbackResult.model,
      cached: fallbackResult.cached,
    };
    yield { type: 'delta', text };
    yield {
      type: 'done',
      text,
      provider,
      providerType,
      model: fallbackResult.model,
      cached: fallbackResult.cached,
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
