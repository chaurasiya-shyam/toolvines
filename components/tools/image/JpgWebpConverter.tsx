'use client';

import type { Tool } from '@/lib/catalog';
import UniversalImageConverter from '@/components/tools/image/UniversalImageConverter';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

export default function JpgWebpConverter({ tool, workflowConfig, onResultChange }: Props) {
  return <UniversalImageConverter tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />;
}
