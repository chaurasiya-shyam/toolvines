import { defineToolTests } from '@/test-utils/tool-test-factory';
import ImageBackgroundRemover from './ImageBackgroundRemover';

defineToolTests({
  Component: ImageBackgroundRemover,
  toolId: 'image-background-remover',
});
