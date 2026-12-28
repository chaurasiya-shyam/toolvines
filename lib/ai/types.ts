export type AiModelTier = 'micro' | 'lite' | 'haiku';

export type AiProviderType = 'bedrock' | 'gemini' | 'groq';

export type AiOutputMode = 'markdown' | 'code' | 'text' | 'json';

export type AiChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export interface AiGenerateOptions {
  tone?: string;
  length?: string;
  sqlDialect?: string;
  sqlSchema?: string;
  bashOs?: string;
  excelApp?: string;
  excelVersion?: string;
  docLanguage?: string;
  commitType?: string;
  breakingChange?: boolean;
  commitFooter?: string;
  metaLimit?: number;
  blogAudience?: string;
  blogAngle?: string;
  summaryStyle?: string;
  emailType?: string;
  coverCompany?: string;
  coverLength?: string;
  sopDept?: string;
  sopCompliance?: string;
  jdSeniority?: string;
  jdCompanyType?: string;
  jdSalary?: string;
  jobWorkMode?: string;
  jobLocation?: string;
  promptTarget?: string;
  promptMode?: string;
  notesFormat?: string;
  toolIdContext?: string;
  toolFamilyContext?: string;
}

export type AiAttemptAdmission = (modelId: string) => Promise<boolean>;

/**
 * What a provider learned about one admitted attempt, so its budget reservation
 * can be released (request refused before processing), settled to measured usage,
 * or kept (anything ambiguous, such as timeouts or server errors).
 */
export type AiAttemptOutcome =
  | { model: string; kind: 'rejected' }
  | { model: string; kind: 'usage'; inputTokens: number; outputTokens: number }
  | { model: string; kind: 'unknown' };
export type AiAttemptSettlement = (outcome: AiAttemptOutcome) => Promise<void>;

/** Provider HTTP statuses that mean the request was refused before any model work. */
export function isRejectedBeforeBilling(status: number | undefined): boolean {
  return status === 400 || status === 401 || status === 403 || status === 404 ||
    status === 413 || status === 422 || status === 429;
}

/** Report an attempt outcome without letting budget bookkeeping break the request. */
export async function settleAttempt(settle: AiAttemptSettlement | undefined, outcome: AiAttemptOutcome): Promise<void> {
  if (!settle) return;
  try { await settle(outcome); } catch { /* bookkeeping failures are logged by the settler */ }
}

/** All production network model attempts must have an authoritative admission callback. */
export function requireAttemptAdmission(admit?: AiAttemptAdmission): void {
  if (!admit && process.env.NODE_ENV === 'production' && !process.env.VITEST) {
    throw new Error('Model attempt requires budget admission.');
  }
}

export interface AIProvider {
  generate(prompt: string, systemPrompt?: string, maxTokens?: number, admit?: AiAttemptAdmission, settle?: AiAttemptSettlement): Promise<string>;
}

export interface BedrockInvokeParams {
  modelId: string;
  fallbackModelId?: string;
  admit?: AiAttemptAdmission;
  settle?: AiAttemptSettlement;
  systemPrompt: string;
  messages: AiChatMessage[];
  maxTokens: number;
  temperature: number;
  structuredTool?: {
    name: string;
    description: string;
    schema: Record<string, unknown>;
  };
}

export interface BedrockInvokeResult {
  text: string;
  structuredJson?: Record<string, unknown>;
  modelId: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}

export interface AIRequest {
  tool: string;
  prompt: string;
}

export interface AIResponse {
  success: boolean;
  provider?: string;
  providerType?: AiProviderType;
  model?: string;
  cached: boolean;
  data?: string;
  structuredData?: Record<string, unknown>;
  quotaRemaining?: number;
  quotaLimit?: number;
  budgetShieldActive?: boolean;
  message?: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

export interface LogPayload {
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  event: string;
  tool?: string;
  provider?: string;
  model?: string;
  cached?: boolean;
  durationMs?: number;
  inputTokens?: number;
  outputTokens?: number;
  costMicroUsd?: number;
  error?: string;
  ip?: string;
}

/**
 * Structured logger utility
 */
export function logStructured(payload: LogPayload): void {
  // Never forward arbitrary exception text, remote response details, network
  // identifiers or user-supplied strings. Include only stable categorical labels
  // from internal call sites and bounded numeric metrics.
  const { timestamp, level, event, tool, provider, model, cached, durationMs, inputTokens, outputTokens, costMicroUsd, error } = payload;
  const token = (value: unknown) => typeof value === 'string' && /^[a-z0-9._:-]{1,100}$/i.test(value) ? value : undefined;
  const metric = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
  console.log(JSON.stringify({ timestamp, level, event: token(event) ?? 'ai_event', tool: token(tool), provider: token(provider),
    model: token(model), cached, durationMs: metric(durationMs), inputTokens: metric(inputTokens), outputTokens: metric(outputTokens),
    costMicroUsd: metric(costMicroUsd), ...(error ? { error: classifyLogError(error) } : {}) }));
}

/**
 * Map raw error text to a fixed category so operators can tell throttling,
 * timeouts and HTTP failures apart without logging the text itself.
 */
export function classifyLogError(error: string): string {
  const status = /\b(?:http|status)[\s:=_-]*([1-5]\d\d)\b/i.exec(error);
  if (status) return `http_${status[1]}`;
  if (/\bis missing\b|not configured|\bmissing\b.*(?:env|key|token|url|secret)/i.test(error)) return 'not_configured';
  if (/throttl|too many requests|rate exceeded|rate limit exceeded/i.test(error)) return 'throttled';
  if (/time(?:d)?\s?out|abort/i.test(error)) return 'timeout';
  if (/budget|quota/i.test(error)) return 'budget';
  if (/unavailable|econn|enotfound|network|fetch failed/i.test(error)) return 'unavailable';
  return 'operation_failed';
}
