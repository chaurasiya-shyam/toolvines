import { defineToolTests } from '@/test-utils/tool-test-factory';
import ImageDiffViewer from './ImageDiffViewer';

defineToolTests({
  Component: ImageDiffViewer,
  toolId: 'image-diff-viewer',
});
