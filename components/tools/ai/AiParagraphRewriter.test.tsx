import { defineToolTests } from '@/test-utils/tool-test-factory';
import ParagraphRewriter from './ParagraphRewriter';

defineToolTests({
  Component: ParagraphRewriter,
  toolId: 'ai-paragraph-rewriter',
});
