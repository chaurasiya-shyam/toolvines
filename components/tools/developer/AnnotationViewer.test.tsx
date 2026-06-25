import { defineToolTests } from '@/test-utils/tool-test-factory';
import UniversalAnnotationTool from './UniversalAnnotationTool';

defineToolTests({
  Component: UniversalAnnotationTool,
  toolId: 'annotation-viewer',
});

