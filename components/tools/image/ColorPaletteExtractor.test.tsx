import { defineToolTests } from '@/test-utils/tool-test-factory';
import ColorPaletteExtractor from './ColorPaletteExtractor';

defineToolTests({
  Component: ColorPaletteExtractor,
  toolId: 'color-palette-extractor',
});
