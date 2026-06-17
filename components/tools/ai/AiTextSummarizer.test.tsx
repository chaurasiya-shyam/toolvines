import { defineToolTests } from '@/test-utils/tool-test-factory';
import TextSummarizer from './TextSummarizer';

defineToolTests({
  Component: TextSummarizer,
  toolId: 'ai-text-summarizer',
});
