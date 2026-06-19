/**
 * AI Service for client-side OpenAI integration.
 * Makes direct requests to OpenAI if a user key is provided,
 * otherwise proxies through our secure server API endpoint.
 */

export interface OpenAiCompletionParams {
  apiKey?: string; // Optional client-provided key
  systemPrompt: string;
  userPrompt: string;
  tone?: string;
  model?: string;
  temperature?: number;
}

export function sanitizeErrorMessage(message: string): string {
  if (!message) return message;
  return message.replace(/sk-[a-zA-Z0-9-]{12,}/gi, 'sk-...[masked]');
}

export async function callOpenAi(params: OpenAiCompletionParams): Promise<string> {
  try {
    const { apiKey, systemPrompt, userPrompt, tone, model = 'gpt-4o-mini', temperature = 0.7 } = params;

    // If a client API key is provided, execute direct browser-to-OpenAI request
    if (apiKey) {
      const messages = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt + (tone ? `\n\nDesired output tone: ${tone}` : '') },
      ];

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature,
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error('We are experiencing high traffic right now. Please try again after some time.');
        }
        let message = `Request failed with status ${response.status}`;
        try {
          const errorText = await response.text();
          try {
            const errorData = JSON.parse(errorText);
            message = errorData?.error?.message || errorData?.error || errorText;
          } catch {
            if (errorText && errorText.trim().length < 200) {
              message = errorText.trim();
            }
          }
        } catch {}
        throw new Error(`OpenAI API Error: ${message}`);
      }

      const data = await response.json();
      return data.choices?.[0]?.message?.content?.trim() || '';
    }

    // If no client API key is provided, proxy securely through the Next.js API route
    const response = await fetch('/api/ai', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        systemPrompt,
        userPrompt,
        tone,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error('We are experiencing high traffic right now. Please try again after some time.');
      }
      let message = `Request failed with status ${response.status}`;
      try {
        const errorText = await response.text();
        try {
          const errorData = JSON.parse(errorText);
          message = errorData?.error || errorText;
        } catch {
          if (errorText && errorText.trim().length < 200) {
            message = errorText.trim();
          }
        }
      } catch {}
      throw new Error(message);
    }

    const data = await response.json();
    return data.content || '';
  } catch (error: any) {
    throw new Error(sanitizeErrorMessage(error?.message || 'AI generation failed.'));
  }
}

/**
 * Checks if the server has a secure OpenAI API key configured.
 * Makes a quick lightweight check (can be used for UI status indicators).
 */
export async function checkServerAiStatus(): Promise<boolean> {
  try {
    const response = await fetch('/api/ai', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        systemPrompt: 'status check',
        userPrompt: 'status check',
      }),
    });
    // A 501 status code indicates the key is NOT configured.
    // A 200, 400, or other standard responses indicate the route is active and key is present.
    return response.status !== 501;
  } catch {
    return false;
  }
}
