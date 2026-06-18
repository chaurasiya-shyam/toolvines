import { defineToolTests } from '@/test-utils/tool-test-factory';
import ImageToolsEngine from './ImageToolsEngine';

defineToolTests({
  Component: ImageToolsEngine,
  toolId: 'image-background-remover',
});
