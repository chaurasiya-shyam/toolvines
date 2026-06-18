import { defineToolTests } from '@/test-utils/tool-test-factory';
import ConversionEngine from './ConversionEngine';

defineToolTests({
  Component: ConversionEngine,
  toolId: 'fuel-economy-converter',
});
