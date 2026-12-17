import { defineToolTests } from '@/test-utils/tool-test-factory';
import MarkdownEditor from './MarkdownEditor';

defineToolTests({
  Component: MarkdownEditor,
  toolId: 'markdown-to-html',
});
