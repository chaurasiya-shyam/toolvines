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

export interface AIProvider {
  generate(prompt: string, systemPrompt?: string): Promise<string>;
}

export interface BedrockInvokeParams {
  modelId: string;
  fallbackModelId?: string;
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
  console.log(JSON.stringify(payload));
}
