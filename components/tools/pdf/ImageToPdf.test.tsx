import { defineToolTests } from '@/test-utils/tool-test-factory';
import ImageToPdf from './ImageToPdf';

defineToolTests({
  Component: ImageToPdf,
  toolId: 'image-to-pdf',
});
