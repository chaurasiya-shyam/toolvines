import { defineToolTests } from '@/test-utils/tool-test-factory';
import PdfToWord from './PdfToWord';

defineToolTests({
  Component: PdfToWord,
  toolId: 'pdf-to-word',
});
