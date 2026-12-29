import {
  AIProvider,
  isRejectedBeforeBilling,
  logStructured,
  requireAttemptAdmission,
  settleAttempt,
  type AiAttemptAdmission,
  type AiAttemptSettlement,
} from '../types';

// The Llama 3.x and Mixtral models were shut down by Groq; these are the
// recommended replacements. GPT-OSS models reason before answering, so reasoning
// is kept low, left out of the reply, and given a small separate allowance.
export const GROQ_CANDIDATE_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
export const GROQ_REASONING_ALLOWANCE_TOKENS = 512;

export class GroqProvider implements AIProvider {
  private apiKey: string;
  private timeoutMs: number;

  constructor(timeoutMs = 15000) {
    this.apiKey = (process.env.GROQ_API_KEY || '').trim();
    this.timeoutMs = timeoutMs;
  }

  async generate(
    prompt: string,
    systemPrompt?: string,
    maxTokens = 1000,
    admit?: AiAttemptAdmission,
    settle?: AiAttemptSettlement,
  ): Promise<string> {
    requireAttemptAdmission(admit);
    if (!Number.isSafeInteger(maxTokens) || maxTokens < 1 || maxTokens > 4000) throw new Error('Invalid output limit.');
    if (!this.apiKey) {
      throw new Error('Groq API key is not configured.');
    }

    const messages = [];
    if (systemPrompt) {
      messages.push({
        role: 'system',
        content: systemPrompt,
      });
    }
    messages.push({
      role: 'user',
      content: prompt,
    });

    let lastError: any = null;

    for (const model of GROQ_CANDIDATE_MODELS) {
      if (admit && !await admit(model)) throw new Error('AI budget admission refused.');
      const url = 'https://api.groq.com/openai/v1/chat/completions';
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const response = await fetch(url, {
          method: 'POST',
          redirect: 'error',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages,
            temperature: 0.7,
            reasoning_effort: 'low',
            include_reasoning: false,
            max_completion_tokens: maxTokens + GROQ_REASONING_ALLOWANCE_TOKENS,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const errorMsg = `HTTP status ${response.status}`;
          await settleAttempt(settle, isRejectedBeforeBilling(response.status)
            ? { model, kind: 'rejected' } : { model, kind: 'unknown' });

          if (response.status === 429 || response.status === 503 || response.status === 404) {
            lastError = new Error(`Groq ${model} failed [Status ${response.status}]: ${errorMsg}`);
            continue;
          }

          throw new Error(`Groq Provider Failed: [Status ${response.status}] ${errorMsg}`);
        }

        const data = await response.json();
        const inputTokens = data?.usage?.prompt_tokens;
        const outputTokens = data?.usage?.completion_tokens;
        await settleAttempt(settle, Number.isSafeInteger(inputTokens) && Number.isSafeInteger(outputTokens)
          ? { model, kind: 'usage', inputTokens, outputTokens } : { model, kind: 'unknown' });
        const text = data?.choices?.[0]?.message?.content;
        if (typeof text !== 'string' || !text.trim()) {
          lastError = new Error(`Groq ${model} response did not return message content.`);
          continue;
        }

        return text;
      } catch (err: any) {
        const isTimeout = err?.name === 'AbortError';
        const errorMsg = isTimeout ? 'Request timed out' : 'Provider attempt failed';

        logStructured({
          timestamp: new Date().toISOString(),
          level: 'WARN',
          event: 'groq_model_attempt_failed',
          provider: 'groq',
          model,
          error: errorMsg,
        });

        lastError = new Error(errorMsg);
      } finally {
        clearTimeout(id);
      }
    }

    throw lastError || new Error('All Groq models failed to generate a response.');
  }
}

