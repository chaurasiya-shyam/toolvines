import { AIProvider, logStructured } from '../types';

const CANDIDATE_MODELS = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-flash-8b'];

export class GeminiProvider implements AIProvider {
  private apiKey: string;
  private timeoutMs: number;

  constructor(timeoutMs = 15000) {
    this.apiKey = (process.env.GEMINI_API_KEY || '').trim();
    this.timeoutMs = timeoutMs;
  }

  async generate(prompt: string, systemPrompt?: string): Promise<string> {
    if (!this.apiKey) {
      throw new Error('Gemini API key is not configured.');
    }

    const bodyPayload: any = {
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

    // Try candidate models in order (e.g. gemini-2.0-flash -> gemini-1.5-flash -> gemini-1.5-flash-8b)
    for (const model of CANDIDATE_MODELS) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.apiKey}`;
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(bodyPayload),
          signal: controller.signal,
        });

        clearTimeout(id);

        if (!response.ok) {
          let errorMsg = `HTTP error! status: ${response.status}`;
          try {
            const errData = await response.json();
            errorMsg = errData?.error?.message || errorMsg;
          } catch {}

          // If rate limited or model unavailable, continue to the next model in chain
          if (response.status === 429 || response.status === 503 || response.status === 404) {
            lastError = new Error(`Gemini ${model} failed [Status ${response.status}]: ${errorMsg}`);
            continue;
          }

          throw new Error(`Gemini Provider Failed: [Status ${response.status}] ${errorMsg}`);
        }

        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text === undefined || text === null) {
          lastError = new Error(`Gemini ${model} response did not return content text.`);
          continue;
        }

        return text;
      } catch (err: any) {
        clearTimeout(id);
        const isTimeout = err.name === 'AbortError' || err.message?.includes('timeout') || err.message?.includes('aborted');
        const errorMsg = isTimeout ? 'Request timed out' : err?.message || String(err);

        logStructured({
          timestamp: new Date().toISOString(),
          level: 'WARN',
          event: 'gemini_model_attempt_failed',
          provider: 'gemini',
          model,
          error: errorMsg,
        });

        lastError = err;
      }
    }

    throw lastError || new Error('All Gemini models failed to generate a response.');
  }
}

