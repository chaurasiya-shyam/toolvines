'use client';

import type { Tool } from '@/lib/catalog';
import AiToolBase from '@/components/tools/ai/AiToolBase';
import { callOpenAi } from '@/lib/ai-service';

export default function ParagraphRewriter({ tool: _tool }: { tool: Tool }) {
  void _tool;
  return (
    <AiToolBase
      placeholder="Paste the paragraph you want rewritten"
      buttonLabel="Rewrite"
      showToneSelector
      transform={async (input, tone, apiKey, options) => {
        if (options?.hasAiSupport) {
          return await callOpenAi({
            apiKey: apiKey || undefined,
            model: options.model,
            temperature: options.temperature,
            systemPrompt: `You are a copywriter. Rewrite the user's paragraph in a ${tone} tone.`,
            userPrompt: input + (tone ? `\n\nTone constraint: Maintain a ${tone} tone.` : ''),
            tone,
            tool: 'ai-paragraph-rewriter',
          });
        }

        // Local fallback
        return `${tone.charAt(0).toUpperCase() + tone.slice(1)} tone:\n${input.replace(/\s+/g, ' ').trim()}`;
      }}
    />
  );
}
