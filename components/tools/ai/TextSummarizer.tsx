'use client';

import type { Tool } from '@/lib/catalog';
import AiToolBase from '@/components/tools/ai/AiToolBase';
import { callOpenAi } from '@/lib/ai-service';

export default function TextSummarizer({ tool: _tool }: { tool: Tool }) {
  void _tool;
  return (
    <AiToolBase
      placeholder="Paste the text you want summarized"
      buttonLabel="Summarize"
      transform={async (input, tone, apiKey, options) => {
        if (options?.hasAiSupport) {
          return await callOpenAi({
            apiKey: apiKey || undefined,
            model: options.model,
            temperature: options.temperature,
            systemPrompt: 'You are a summarizing assistant. Condense the user\'s text into a concise summary focusing on the key points.',
            userPrompt: input,
            tool: 'ai-text-summarizer',
          });
        }

        // Local fallback
        const sentences = input.split(/[.!?]+/).map((item) => item.trim()).filter(Boolean);
        return sentences.slice(0, 3).join('. ') + (sentences.length ? '.' : '');
      }}
    />
  );
}
