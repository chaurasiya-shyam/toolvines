import { defineToolTests } from '@/test-utils/tool-test-factory';
import TextUtilitiesEngine from './TextUtilitiesEngine';

defineToolTests({
  Component: TextUtilitiesEngine,
  toolId: 'random-text-generator',
});
