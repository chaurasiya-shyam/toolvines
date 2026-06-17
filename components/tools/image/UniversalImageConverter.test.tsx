import { defineToolTests } from '@/test-utils/tool-test-factory';
import UniversalImageConverter from './UniversalImageConverter';

defineToolTests({
  Component: UniversalImageConverter,
  toolId: 'universal-image-converter',
});
