import { AIProvider, logStructured } from '../types';

export class GroqProvider implements AIProvider {
  private apiKey: string;
  private model: string;
  private timeoutMs: number;

  constructor(timeoutMs = 15000) {
    this.apiKey = (process.env.GROQ_API_KEY || '').trim();
    this.model = 'llama-3.1-8b-instant';
    this.timeoutMs = timeoutMs;
  }

  async generate(prompt: string, systemPrompt?: string): Promise<string> {
    if (!this.apiKey) {
      throw new Error('Groq API key is not configured.');
    }

    const url = 'https://api.groq.com/openai/v1/chat/completions';
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), this.timeoutMs);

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

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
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

        throw new Error(`Groq Provider Failed: [Status ${response.status}] ${errorMsg}`);
      }

      const data = await response.json();
      const text = data?.choices?.[0]?.message?.content;
      if (text === undefined || text === null) {
        throw new Error('Groq response did not return message content.');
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
        provider: 'groq',
        error: errorMsg,
      });

      throw err;
    }
  }
}
