import type { Tool } from '@/lib/catalog';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';

export type ToolRendererProps = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

export type ToolRendererMap = Record<string, (props: ToolRendererProps) => React.ReactNode>;
