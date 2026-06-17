import { defineToolTests } from '@/test-utils/tool-test-factory';
import ImageCompressor from './ImageCompressor';

defineToolTests({
  Component: ImageCompressor,
  toolId: 'image-compressor',
});
