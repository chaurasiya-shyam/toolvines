 'use client';

import type { Tool } from '@/lib/mock-data';
import AiToolBase from '@/components/tools/ai/AiToolBase';

export default function ParagraphRewriter({ tool: _tool }: { tool: Tool }) {
  void _tool;
  return (
    <AiToolBase
      placeholder="Paste the paragraph you want rewritten"
      buttonLabel="Rewrite"
      showToneSelector
      transform={(input, tone) => `${tone.charAt(0).toUpperCase() + tone.slice(1)} tone:\n${input.replace(/\s+/g, ' ').trim()}`}
    />
  );
}
