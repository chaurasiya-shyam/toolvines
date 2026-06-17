import { defineToolTests } from '@/test-utils/tool-test-factory';
import PdfExtractor from './PdfExtractor';

defineToolTests({
  Component: PdfExtractor,
  toolId: 'pdf-page-extractor',
});
