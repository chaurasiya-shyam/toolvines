import { defineToolTests } from '@/test-utils/tool-test-factory';
import JpgPngConverter from './JpgPngConverter';

defineToolTests({
  Component: JpgPngConverter,
  toolId: 'jpg-png-converter',
});
