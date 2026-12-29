import { defineToolTests } from '@/test-utils/tool-test-factory';
import PdfViewer from './PdfViewer';

defineToolTests({
  Component: PdfViewer,
  toolId: 'pdf-viewer',
});
