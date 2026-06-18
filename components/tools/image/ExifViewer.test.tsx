import { defineToolTests } from '@/test-utils/tool-test-factory';
import ExifViewer from './ExifViewer';

defineToolTests({
  Component: ExifViewer,
  toolId: 'exif-viewer',
});
