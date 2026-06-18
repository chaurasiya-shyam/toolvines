import { defineToolTests } from '@/test-utils/tool-test-factory';
import ImageWatermarkTool from './ImageWatermarkTool';

defineToolTests({
  Component: ImageWatermarkTool,
  toolId: 'image-watermark-tool',
});
