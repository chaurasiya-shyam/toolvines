import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const TextSummarizer = dynamic(() => import('@/components/tools/ai/TextSummarizer'));
const ParagraphRewriter = dynamic(() => import('@/components/tools/ai/ParagraphRewriter'));

export const aiToolRenderers: ToolRendererMap = {
  'ai-text-summarizer': ({ tool }) => <TextSummarizer tool={tool} />,
  'ai-paragraph-rewriter': ({ tool }) => <ParagraphRewriter tool={tool} />,
};
