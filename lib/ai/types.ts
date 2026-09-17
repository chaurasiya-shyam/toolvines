export interface AIProvider {
  generate(prompt: string, systemPrompt?: string): Promise<string>;
}

export interface AIRequest {
  tool: string;
  prompt: string;
}

export interface AIResponse {
  success: boolean;
  provider?: string;
  cached: boolean;
  data?: string;
  message?: string;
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
  error?: string;
  ip?: string;
}

/**
 * Structured logger utility
 */
export function logStructured(payload: LogPayload): void {
  console.log(JSON.stringify(payload));
}
