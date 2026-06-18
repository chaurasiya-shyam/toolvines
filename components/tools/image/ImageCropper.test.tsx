import { defineToolTests } from '@/test-utils/tool-test-factory';
import ImageCropper from './ImageCropper';

defineToolTests({
  Component: ImageCropper,
  toolId: 'image-cropper',
});
