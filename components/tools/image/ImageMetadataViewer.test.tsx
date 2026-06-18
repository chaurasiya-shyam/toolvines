import { defineToolTests } from '@/test-utils/tool-test-factory';
import ImageMetadataViewer from './ImageMetadataViewer';

defineToolTests({
  Component: ImageMetadataViewer,
  toolId: 'image-metadata-viewer',
});
