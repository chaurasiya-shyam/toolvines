import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const TextSummarizer = dynamic(() => import('@/components/tools/ai/TextSummarizer'));
const ParagraphRewriter = dynamic(() => import('@/components/tools/ai/ParagraphRewriter'));
const CommitMessageGenerator = dynamic(() => import('@/components/tools/ai/CommitMessageGenerator'));
const AiProductivityEngine = dynamic(() => import('@/components/tools/ai/AiProductivityEngine'));

export const aiToolRenderers: ToolRendererMap = {
  'ai-text-summarizer': ({ tool }) => <TextSummarizer tool={tool} />,
  'ai-paragraph-rewriter': ({ tool }) => <ParagraphRewriter tool={tool} />,
  'commit-message-generator': (props) => <CommitMessageGenerator {...props} />,
  'readme-generator': (props) => <AiProductivityEngine {...props} />,
  'user-story-generator': (props) => <AiProductivityEngine {...props} />,
  'sql-query-generator': (props) => <AiProductivityEngine {...props} />,
  'bash-command-generator': (props) => <AiProductivityEngine {...props} />,
  'excel-formula-generator': (props) => <AiProductivityEngine {...props} />,
  'meta-description-generator': (props) => <AiProductivityEngine {...props} />,
  'blog-title-generator': (props) => <AiProductivityEngine {...props} />,
  'email-generator': (props) => <AiProductivityEngine {...props} />,
  'meeting-notes-summarizer': (props) => <AiProductivityEngine {...props} />,
  'prompt-generator': (props) => <AiProductivityEngine {...props} />,
  'prompt-refiner': (props) => <AiProductivityEngine {...props} />,
  'ai-email-writer': (props) => <AiProductivityEngine {...props} />,
  'ai-resume-builder': (props) => <AiProductivityEngine {...props} />,
  'ai-cover-letter-generator': (props) => <AiProductivityEngine {...props} />,
  'ai-action-item-extractor': (props) => <AiProductivityEngine {...props} />,
  'ai-job-description-generator': (props) => <AiProductivityEngine {...props} />,
  'ai-sop-generator': (props) => <AiProductivityEngine {...props} />,
  'ai-documentation-generator': (props) => <AiProductivityEngine {...props} />,
};
