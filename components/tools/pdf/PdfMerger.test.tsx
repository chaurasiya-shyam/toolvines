import { defineToolTests } from '@/test-utils/tool-test-factory';
import PdfMerger from './PdfMerger';

defineToolTests({
  Component: PdfMerger,
  toolId: 'pdf-merger',
});
