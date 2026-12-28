import {
  AIProvider,
  isRejectedBeforeBilling,
  logStructured,
  requireAttemptAdmission,
  settleAttempt,
  type AiAttemptAdmission,
  type AiAttemptSettlement,
} from '../types';

// Gemini 2.0 and 1.5 models are shut down; requests to them only return 404.
// Flash-Lite first (cheapest), then Flash. Thinking is disabled for both so the
// output budget goes to the answer and spend stays predictable.
export const GEMINI_CANDIDATE_MODELS = ['gemini-2.5-flash-lite', 'gemini-2.5-flash'];

export class GeminiProvider implements AIProvider {
  private apiKey: string;
  private timeoutMs: number;

  constructor(timeoutMs = 15000) {
    this.apiKey = (process.env.GEMINI_API_KEY || '').trim();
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
      throw new Error('Gemini API key is not configured.');
    }

    const bodyPayload: any = {
      generationConfig: { maxOutputTokens: maxTokens, thinkingConfig: { thinkingBudget: 0 } },
      contents: [
        {
          parts: [
            {
              text: prompt,
            },
          ],
        },
      ],
    };

    if (systemPrompt) {
      bodyPayload.systemInstruction = {
        parts: [
          {
            text: systemPrompt,
          },
        ],
      };
    }

    let lastError: any = null;

        for (const model of GEMINI_CANDIDATE_MODELS) {
      if (admit && !await admit(model)) throw new Error('AI budget admission refused.');
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const response = await fetch(url, {
          method: 'POST',
          redirect: 'error',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': this.apiKey,
          },
          body: JSON.stringify(bodyPayload),
          signal: controller.signal,
        });

        if (!response.ok) {
          const errorMsg = `HTTP status ${response.status}`;
          await settleAttempt(settle, isRejectedBeforeBilling(response.status)
            ? { model, kind: 'rejected' } : { model, kind: 'unknown' });

          // If rate limited or model unavailable, continue to the next model in chain
          if (response.status === 429 || response.status === 503 || response.status === 404) {
            lastError = new Error(`Gemini ${model} failed [Status ${response.status}]: ${errorMsg}`);
            continue;
          }

          throw new Error(`Gemini Provider Failed: [Status ${response.status}] ${errorMsg}`);
        }

        const data = await response.json();
        const usage = data?.usageMetadata;
        const inputTokens = usage?.promptTokenCount;
        const outputTokens = (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0);
        await settleAttempt(settle, Number.isSafeInteger(inputTokens) && Number.isSafeInteger(outputTokens)
          ? { model, kind: 'usage', inputTokens, outputTokens } : { model, kind: 'unknown' });
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text !== 'string' || !text.trim()) {
          lastError = new Error(`Gemini ${model} response did not return content text.`);
          continue;
        }

        return text;
      } catch (err: any) {
        const isTimeout = err?.name === 'AbortError';
        const errorMsg = isTimeout ? 'Request timed out' : 'Provider attempt failed';

        logStructured({
          timestamp: new Date().toISOString(),
          level: 'WARN',
          event: 'gemini_model_attempt_failed',
          provider: 'gemini',
          model,
          error: errorMsg,
        });

        lastError = new Error(errorMsg);
      } finally {
        clearTimeout(id);
      }
    }

    throw lastError || new Error('All Gemini models failed to generate a response.');
  }
}

