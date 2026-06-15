import type { Tool } from '@/lib/catalog';
import { toolRenderers } from '@/components/tools/registry';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';

type ToolInterfaceProps = ToolRendererProps & {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

export function ToolInterface({ tool, workflowConfig, onResultChange }: ToolInterfaceProps) {
  const renderer = toolRenderers[tool.id];
  return renderer ? renderer({ tool, workflowConfig, onResultChange }) : null;
}
