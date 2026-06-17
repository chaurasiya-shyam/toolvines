import { defineToolTests } from '@/test-utils/tool-test-factory';
import ImageResizer from './ImageResizer';

defineToolTests({
  Component: ImageResizer,
  toolId: 'image-resizer',
});
