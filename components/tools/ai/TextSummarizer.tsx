 'use client';

import type { Tool } from '@/lib/mock-data';
import AiToolBase from '@/components/tools/ai/AiToolBase';

export default function TextSummarizer({ tool: _tool }: { tool: Tool }) {
  void _tool;
  return (
    <AiToolBase
      placeholder="Paste the text you want summarized"
      buttonLabel="Summarize"
      transform={(input) => {
        const sentences = input.split(/[.!?]+/).map((item) => item.trim()).filter(Boolean);
        return sentences.slice(0, 3).join('. ') + (sentences.length ? '.' : '');
      }}
    />
  );
}
