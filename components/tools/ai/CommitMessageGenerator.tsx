'use client';

import type { Tool } from '@/lib/catalog';
import AiToolBase from '@/components/tools/ai/AiToolBase';
import { callOpenAi } from '@/lib/ai-service';

export default function CommitMessageGenerator({ tool: _tool }: { tool?: Tool }) {
  void _tool;
  return (
    <AiToolBase
      placeholder="Paste your git diff or outline your code changes here..."
      buttonLabel="Generate Commit Message"
      transform={async (input, tone, apiKey, options) => {
        if (options?.hasAiSupport) {
          const sysPrompt = 'You are a professional conventional git commit message generator. Generate a clean, conventional commit message based on the user\'s input code changes or diff details. Format it with a type(scope): description headline followed by bullet points if necessary.';
          return await callOpenAi({
            apiKey: apiKey || undefined,
            model: options.model,
            temperature: options.temperature,
            systemPrompt: sysPrompt,
            userPrompt: input,
            tool: 'commit-message-generator',
          });
        }

        // Local fallback template
        return `feat(auth): optimize login validation callbacks\n\n- Refactor inputs verification logic\n- Clean up error boundaries inside auth callbacks\n- Improve loading state performance`;
      }}
    />
  );
}
