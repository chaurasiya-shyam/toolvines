import { defineToolTests } from '@/test-utils/tool-test-factory';
import WordDocumentViewer from '@/components/tools/pdf/WordToPdf';

defineToolTests({
  Component: WordDocumentViewer,
  toolId: 'word-document-viewer',
});
