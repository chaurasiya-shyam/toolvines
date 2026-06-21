import { AIProvider, logStructured } from '../types';

export class GeminiProvider implements AIProvider {
  private apiKey: string;
  private model: string;
  private timeoutMs: number;

  constructor(timeoutMs = 15000) {
    this.apiKey = (process.env.GEMINI_API_KEY || '').trim();
    this.model = 'gemini-1.5-flash';
    this.timeoutMs = timeoutMs;
  }

  async generate(prompt: string, systemPrompt?: string): Promise<string> {
    if (!this.apiKey) {
      throw new Error('Gemini API key is not configured.');
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), this.timeoutMs);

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

        throw new Error(`Gemini Provider Failed: [Status ${response.status}] ${errorMsg}`);
      }

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text === undefined || text === null) {
        throw new Error('Gemini response did not return content text.');
      }

      return text;
    } catch (err: any) {
      clearTimeout(id);

      const isTimeout = err.name === 'AbortError' || err.message?.includes('timeout') || err.message?.includes('aborted');
      const errorMsg = isTimeout ? 'Request timed out' : err?.message || String(err);

      logStructured({
        timestamp: new Date().toISOString(),
        level: 'ERROR',
        event: 'provider_error',
        provider: 'gemini',
        error: errorMsg,
      });

      throw err;
    }
  }
}
