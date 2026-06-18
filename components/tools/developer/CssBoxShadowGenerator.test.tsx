import { defineToolTests } from '@/test-utils/tool-test-factory';
import CssUiEngine from './CssUiEngine';

defineToolTests({
  Component: CssUiEngine,
  toolId: 'css-box-shadow-generator',
});
