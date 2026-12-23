import dynamic from 'next/dynamic';
import type { ToolRendererMap, ToolRendererProps } from '@/components/tools/registry-types';

const AiWorkspace = dynamic(() => import('@/components/tools/ai/AiWorkspace'));

const renderAiTool = (props: ToolRendererProps) => <AiWorkspace {...props} />;

// Listed by hand so that the form definitions in ai-tools.ts load only on AI pages.
export const aiToolRenderers: ToolRendererMap = {
  'ai-text-summarizer': renderAiTool,
  'ai-paragraph-rewriter': renderAiTool,
  'ai-email-writer': renderAiTool,
  'ai-cover-letter-generator': renderAiTool,
  'blog-title-generator': renderAiTool,
  'meta-description-generator': renderAiTool,
  'prompt-generator': renderAiTool,
  'meeting-notes-summarizer': renderAiTool,
  'ai-job-description-generator': renderAiTool,
  'ai-sop-generator': renderAiTool,
  'user-story-generator': renderAiTool,
  'excel-formula-generator': renderAiTool,
  'sql-query-generator': renderAiTool,
  'bash-command-generator': renderAiTool,
  'commit-message-generator': renderAiTool,
  'ai-documentation-generator': renderAiTool,
  'readme-generator': renderAiTool,
};
