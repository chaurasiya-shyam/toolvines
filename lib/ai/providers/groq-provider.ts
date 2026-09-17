import { AIProvider, logStructured } from '../types';

const GROQ_CANDIDATE_MODELS = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768'];

export class GroqProvider implements AIProvider {
  private apiKey: string;
  private timeoutMs: number;

  constructor(timeoutMs = 15000) {
    this.apiKey = (process.env.GROQ_API_KEY || '').trim();
    this.timeoutMs = timeoutMs;
  }

  async generate(prompt: string, systemPrompt?: string): Promise<string> {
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
      const url = 'https://api.groq.com/openai/v1/chat/completions';
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages,
            temperature: 0.7,
          }),
          signal: controller.signal,
        });

        clearTimeout(id);

        if (!response.ok) {
          let errorMsg = `HTTP error! status: ${response.status}`;
          try {
            const errData = await response.json();
            errorMsg = errData?.error?.message || errorMsg;
          } catch {}

          if (response.status === 429 || response.status === 503 || response.status === 404) {
            lastError = new Error(`Groq ${model} failed [Status ${response.status}]: ${errorMsg}`);
            continue;
          }

          throw new Error(`Groq Provider Failed: [Status ${response.status}] ${errorMsg}`);
        }

        const data = await response.json();
        const text = data?.choices?.[0]?.message?.content;
        if (text === undefined || text === null) {
          lastError = new Error(`Groq ${model} response did not return message content.`);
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
          event: 'groq_model_attempt_failed',
          provider: 'groq',
          model,
          error: errorMsg,
        });

        lastError = err;
      }
    }

    throw lastError || new Error('All Groq models failed to generate a response.');
  }
}

