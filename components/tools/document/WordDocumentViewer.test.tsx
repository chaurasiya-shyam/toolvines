import { defineToolTests } from '@/test-utils/tool-test-factory';
import WordDocumentViewer from './WordDocumentViewer';

defineToolTests({
  Component: WordDocumentViewer,
  toolId: 'word-document-viewer',
});
