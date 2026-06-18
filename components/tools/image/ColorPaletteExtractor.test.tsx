import { defineToolTests } from '@/test-utils/tool-test-factory';
import ImageToolsEngine from './ImageToolsEngine';

defineToolTests({
  Component: ImageToolsEngine,
  toolId: 'color-palette-extractor',
});
