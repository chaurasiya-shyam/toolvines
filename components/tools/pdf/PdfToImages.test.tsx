import { defineToolTests } from '@/test-utils/tool-test-factory';
import PdfToImages from './PdfToImages';

defineToolTests({
  Component: PdfToImages,
  toolId: 'pdf-to-images',
});
