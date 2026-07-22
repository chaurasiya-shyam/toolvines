/**
 * AI Service for client-side AI integration.
 * Makes direct requests to OpenAI if a user key is provided,
 * otherwise proxies through our secure server API endpoint which uses
 * Gemini (primary) or Groq (fallback) with Redis caching.
 */

export interface OpenAiCompletionParams {
  apiKey?: string; // Optional client-provided OpenAI key (for direct OpenAI requests)
  systemPrompt: string;
  userPrompt: string;
  /** Optional multi-turn message history for conversation thread mode.
   *  When provided, replaces the single userPrompt. Format: {role: 'user'|'assistant', content: string}[] */
  messages?: { role: 'user' | 'assistant'; content: string }[];
  tone?: string;
  model?: string;
  temperature?: number;
  tool?: string; // Optional tool identifier (used by server-side orchestrator)
}

export function sanitizeErrorMessage(message: string): string {
  if (!message) return message;
  return message.replace(/sk-[a-zA-Z0-9-]{12,}/gi, 'sk-...[masked]');
}

export async function callOpenAi(params: OpenAiCompletionParams): Promise<string> {
  try {
    const { apiKey, systemPrompt, userPrompt, tone, model = 'gpt-4o-mini', temperature = 0.7, tool } = params;

    // If a client API key is provided, execute direct browser-to-OpenAI request
    if (apiKey) {
      // Build messages array: support multi-turn threads or single turn
      const chatMessages: { role: string; content: string }[] = [
        { role: 'system', content: systemPrompt },
      ];
      if (params.messages && params.messages.length > 0) {
        chatMessages.push(...params.messages);
        if (tone) {
          // Append tone hint to the last user message
          const last = chatMessages[chatMessages.length - 1];
          if (last.role === 'user') last.content += `\n\nDesired output tone: ${tone}`;
        }
      } else {
        chatMessages.push({ role: 'user', content: userPrompt + (tone ? `\n\nDesired output tone: ${tone}` : '') });
      }

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: chatMessages,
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
    const response = await fetch('/api/ai/process', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tool: tool || 'generic-ai',
        prompt: userPrompt,
      }),
    });

    if (!response.ok) {
      let message = `Request failed with status ${response.status}`;
      try {
        const errorData = await response.json();
        message = errorData?.message || errorData?.error || message;
      } catch {}
      throw new Error(message);
    }

    const data = await response.json();
    return data.data || '';
  } catch (error: any) {
    throw new Error(sanitizeErrorMessage(error?.message || 'AI generation failed.'));
  }
}

/**
 * Checks if the server has AI providers configured (Gemini or Groq).
 * Makes a quick lightweight check (can be used for UI status indicators).
 */
export async function checkServerAiStatus(): Promise<boolean> {
  try {
    const response = await fetch('/api/ai/process', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tool: 'status-check',
        prompt: 'test',
      }),
    });
    
    // If we get back a response, check if it indicates AI is configured
    if (response.ok) {
      const data = await response.json();
      return data.success === true;
    }
    
    // A 501 status code or configuration error indicates AI is not configured
    if (response.status === 501) {
      return false;
    }
    
    // Try to parse error message to detect configuration issues
    try {
      const errorData = await response.json();
      const message = errorData?.message || errorData?.error || '';
      if (message.includes('not configured') || message.includes('configuration error')) {
        return false;
      }
    } catch {}
    
    // For other errors, assume the service is configured but having temporary issues
    return true;
  } catch {
    return false;
  }
}
