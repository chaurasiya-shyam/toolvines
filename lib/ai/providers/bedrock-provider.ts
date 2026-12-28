import {
  BedrockRuntimeClient,
  ConverseCommand,
  ConverseStreamCommand,
  type ConverseCommandInput,
  type ConverseStreamCommandInput,
  type Message,
} from '@aws-sdk/client-bedrock-runtime';
import {
  isRejectedBeforeBilling,
  logStructured,
  requireAttemptAdmission,
  settleAttempt,
  type AIProvider,
  type AiAttemptAdmission,
  type AiAttemptSettlement,
  type AiChatMessage,
  type BedrockInvokeParams,
  type BedrockInvokeResult,
} from '../types';
import { BEDROCK_TIER_PROFILES } from '../task-specs';

const RETRYABLE_ERROR_NAMES = new Set([
  'ThrottlingException',
  'ServiceUnavailableException',
  'ModelTimeoutException',
  'ModelNotReadyException',
  'InternalServerException',
  'ResourceNotFoundException',
  'AccessDeniedException',
  'ValidationException',
]);

export function getBedrockRegion(): string {
  return (
    process.env.BEDROCK_REGION ||
    process.env.AWS_REGION ||
    process.env.AWS_DEFAULT_REGION ||
    'ap-south-1'
  ).trim();
}

export function isBedrockConfigured(): boolean {
  const explicitlyDisabled = (process.env.AWS_BEDROCK_ENABLED || '').toLowerCase() === 'false';
  if (explicitlyDisabled) return false;

  const explicitlyEnabled =
    (process.env.AWS_BEDROCK_ENABLED || '').toLowerCase() === 'true' ||
    (process.env.BEDROCK_ENABLED || '').toLowerCase() === 'true';

  if (explicitlyEnabled) return true;

  const hasAwsKeys = Boolean(
    (process.env.AWS_ACCESS_KEY_ID || '').trim() &&
      (process.env.AWS_SECRET_ACCESS_KEY || '').trim(),
  );
  const hasAwsRuntimeRole = Boolean(
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.AWS_EXECUTION_ENV ||
      process.env.ECS_CONTAINER_METADATA_URI ||
      process.env.ECS_CONTAINER_METADATA_URI_V4 ||
      process.env.AWS_WEB_IDENTITY_TOKEN_FILE,
  );

  return hasAwsKeys || hasAwsRuntimeRole;
}

function getGuardrailConfig(): ConverseCommandInput['guardrailConfig'] {
  const guardrailIdentifier = (process.env.BEDROCK_GUARDRAIL_ID || '').trim();
  const guardrailVersion = (process.env.BEDROCK_GUARDRAIL_VERSION || 'DRAFT').trim();
  if (!guardrailIdentifier) return undefined;
  return {
    guardrailIdentifier,
    guardrailVersion,
  };
}

function toBedrockMessages(messages: AiChatMessage[]): Message[] {
  // Bedrock Converse requires conversations to start with a user turn and alternate roles
  const sanitized: AiChatMessage[] = [];
  for (const msg of messages) {
    const content = (msg.content || '').trim();
    if (!content) continue;
    if (sanitized.length === 0 && msg.role !== 'user') {
      // Fold leading assistant draft into the first user context or skip standalone opening
      sanitized.push({ role: 'user', content: `Reference context:\n${content}` });
      continue;
    }
    const prev = sanitized[sanitized.length - 1];
    if (prev && prev.role === msg.role) {
      prev.content = `${prev.content}\n\n${content}`;
    } else {
      sanitized.push({ role: msg.role, content });
    }
  }

  return sanitized.map((msg) => ({
    role: msg.role,
    content: [{ text: msg.content }],
  }));
}

function httpStatusOf(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const status = (err as { $metadata?: { httpStatusCode?: unknown } }).$metadata?.httpStatusCode;
  return typeof status === 'number' ? status : undefined;
}

function isFallbackEligible(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const anyErr = err as { name?: string; $metadata?: { httpStatusCode?: number }; message?: string };
  if (anyErr.name && RETRYABLE_ERROR_NAMES.has(anyErr.name)) return true;
  const status = anyErr.$metadata?.httpStatusCode;
  if (status && (status === 429 || status >= 500 || status === 400 || status === 403 || status === 404)) {
    return true;
  }
  const msg = anyErr.message || '';
  return /throttl|rate|timeout|unavailable|model|access/i.test(msg);
}

const MARKETPLACE_BILLING_COOLDOWN_MS = 15 * 60 * 1000;
const billingDeniedModelUntil = new Map<string, number>();

export function resetBedrockModelCooldownsForTests(): void {
  billingDeniedModelUntil.clear();
}

function isMarketplaceBillingError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const msg = (err as { message?: string }).message || '';
  return /INVALID_PAYMENT_INSTRUMENT|AWS Marketplace subscription|aws-marketplace:ViewSubscriptions|aws-marketplace:Subscribe/i.test(msg);
}

function resolveCandidateModels(primary?: string, fallback?: string): string[] {
  const candidates = Array.from(
    new Set([primary, fallback].filter((id): id is string => Boolean(id && id.trim()))),
  );
  if (candidates.length <= 1) return candidates;
  const now = Date.now();
  const ready = candidates.filter((id) => (billingDeniedModelUntil.get(id) ?? 0) <= now);
  return ready.length > 0 ? ready : candidates;
}

export type BedrockStreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'done'; modelId: string; truncated?: boolean; usage?: { inputTokens: number; outputTokens: number } };

/** A streamed answer may take this long in all, just under the 60 seconds the server is given. */
const STREAM_DEADLINE_MS = 52_000;

export class BedrockProvider implements AIProvider {
  private client: BedrockRuntimeClient | null = null;
  private timeoutMs: number;
  private region: string;

  constructor(timeoutMs = 25000, client?: BedrockRuntimeClient) {
    this.timeoutMs = timeoutMs;
    this.region = getBedrockRegion();
    if (client) {
      this.client = client;
    }
  }

  private getClient(): BedrockRuntimeClient {
    const currentRegion = getBedrockRegion();
    if (!this.client || currentRegion !== this.region) {
      this.region = currentRegion;
      this.client = new BedrockRuntimeClient({
        region: this.region,
        maxAttempts: 1,
      });
    }
    return this.client;
  }

  private buildInput(modelId: string, params: BedrockInvokeParams): ConverseCommandInput {
    const guardrailConfig = getGuardrailConfig();
    const input: ConverseCommandInput = {
      modelId,
      system: params.systemPrompt ? [{ text: params.systemPrompt }] : undefined,
      messages: toBedrockMessages(params.messages),
      inferenceConfig: {
        maxTokens: params.maxTokens,
        temperature: params.temperature,
      },
      ...(guardrailConfig ? { guardrailConfig } : {}),
    };

    if (params.structuredTool) {
      input.toolConfig = {
        tools: [
          {
            toolSpec: {
              name: params.structuredTool.name,
              description: params.structuredTool.description,
              inputSchema: {
                json: params.structuredTool.schema as Record<string, never>,
              },
            },
          },
        ],
        toolChoice: {
          tool: { name: params.structuredTool.name },
        },
      };
    }

    return input;
  }

  async generate(
    prompt: string,
    systemPrompt = '',
    maxTokens = 1000,
    admit?: AiAttemptAdmission,
    settle?: AiAttemptSettlement,
  ): Promise<string> {
    const res = await this.invokeConverse({
      modelId: BEDROCK_TIER_PROFILES.lite.primary,
      fallbackModelId: BEDROCK_TIER_PROFILES.lite.fallback,
      systemPrompt,
      messages: [{ role: 'user', content: prompt }],
      maxTokens,
      admit,
      settle,
      temperature: 0.4,
    });
    await settleAttempt(settle, res.usage
      ? { model: res.modelId, kind: 'usage', inputTokens: res.usage.inputTokens, outputTokens: res.usage.outputTokens }
      : { model: res.modelId, kind: 'unknown' });
    return res.text;
  }

  async invokeConverse(params: BedrockInvokeParams): Promise<BedrockInvokeResult> {
    requireAttemptAdmission(params.admit);
    const uniqueCandidates = resolveCandidateModels(params.modelId, params.fallbackModelId);
    let lastError: unknown = null;

    for (const candidateModel of uniqueCandidates) {
      if (params.admit && !await params.admit(candidateModel)) throw new Error('AI budget admission refused.');
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const input = this.buildInput(candidateModel, params);
        const response = await this.getClient().send(new ConverseCommand(input), {
          abortSignal: controller.signal,
        });
        clearTimeout(timeoutHandle);

        const contentBlocks = response.output?.message?.content ?? [];
        let textOutput = '';
        let structuredJson: Record<string, unknown> | undefined;

        for (const block of contentBlocks) {
          if (block.text) {
            textOutput += block.text;
          }
          if (block.toolUse?.input && typeof block.toolUse.input === 'object') {
            structuredJson = block.toolUse.input as Record<string, unknown>;
            if (!textOutput) {
              textOutput = JSON.stringify(structuredJson);
            }
          }
        }

        if (!textOutput && !structuredJson) {
          throw new Error(`Bedrock model ${candidateModel} returned empty content.`);
        }

        return {
          text: textOutput.trim(),
          structuredJson,
          modelId: candidateModel,
          usage: response.usage
            ? {
                inputTokens: response.usage.inputTokens ?? 0,
                outputTokens: response.usage.outputTokens ?? 0,
              }
            : undefined,
        };
      } catch (err) {
        clearTimeout(timeoutHandle);
        lastError = err;
        if (isMarketplaceBillingError(err)) {
          billingDeniedModelUntil.set(candidateModel, Date.now() + MARKETPLACE_BILLING_COOLDOWN_MS);
        }
        await settleAttempt(params.settle, isRejectedBeforeBilling(httpStatusOf(err))
          ? { model: candidateModel, kind: 'rejected' } : { model: candidateModel, kind: 'unknown' });
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'WARN',
          event: 'bedrock_model_attempt_failed',
          provider: 'bedrock',
          model: candidateModel,
          error: err instanceof Error ? err.message : String(err),
        });

        if (!isFallbackEligible(err)) {
          throw err;
        }
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error('All configured Amazon Bedrock inference profiles failed.');
  }

  async *invokeConverseStream(params: BedrockInvokeParams): AsyncGenerator<BedrockStreamEvent> {
    requireAttemptAdmission(params.admit);
    const uniqueCandidates = resolveCandidateModels(params.modelId, params.fallbackModelId);
    let lastError: unknown = null;
    const deadline = Date.now() + STREAM_DEADLINE_MS;

    for (const candidateModel of uniqueCandidates) {
      if (params.admit && !await params.admit(candidateModel)) throw new Error('AI budget admission refused.');
      const controller = new AbortController();
      let timeoutHandle = setTimeout(() => controller.abort(), this.timeoutMs);
      let emittedAny = false;

      try {
        const input = this.buildInput(candidateModel, params) as ConverseStreamCommandInput;
        const response = await this.getClient().send(new ConverseStreamCommand(input), {
          abortSignal: controller.signal,
        });

        if (!response.stream) {
          throw new Error(`Bedrock stream missing for ${candidateModel}.`);
        }

        let truncated = false;
        let usage: { inputTokens: number; outputTokens: number } | undefined;

        for await (const chunk of response.stream) {
          const textDelta = chunk.contentBlockDelta?.delta?.text;
          if (textDelta) {
            if (!emittedAny) {
              // Text is arriving, so let a long answer finish.
              clearTimeout(timeoutHandle);
              timeoutHandle = setTimeout(() => controller.abort(), Math.max(0, deadline - Date.now()));
            }
            emittedAny = true;
            yield { type: 'delta', text: textDelta };
          }
          if (chunk.messageStop?.stopReason === 'max_tokens') truncated = true;
          if (chunk.metadata?.usage) {
            usage = {
              inputTokens: chunk.metadata.usage.inputTokens ?? 0,
              outputTokens: chunk.metadata.usage.outputTokens ?? 0,
            };
          }
        }

        clearTimeout(timeoutHandle);
        if (!emittedAny) {
          throw new Error(`Bedrock stream from ${candidateModel} returned no text.`);
        }

        yield { type: 'done', modelId: candidateModel, truncated, usage };
        return;
      } catch (err) {
        clearTimeout(timeoutHandle);
        lastError = err;
        if (isMarketplaceBillingError(err)) {
          billingDeniedModelUntil.set(candidateModel, Date.now() + MARKETPLACE_BILLING_COOLDOWN_MS);
        }
        // Only a request refused before any text streamed is known to be unbilled.
        await settleAttempt(params.settle, !emittedAny && isRejectedBeforeBilling(httpStatusOf(err))
          ? { model: candidateModel, kind: 'rejected' } : { model: candidateModel, kind: 'unknown' });
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'WARN',
          event: 'bedrock_stream_attempt_failed',
          provider: 'bedrock',
          model: candidateModel,
          error: err instanceof Error ? err.message : String(err),
        });

        // Once text has been sent, a second model would append a different answer to it.
        if (emittedAny || !isFallbackEligible(err)) {
          throw err;
        }
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error('All Amazon Bedrock streaming profiles failed.');
  }
}
