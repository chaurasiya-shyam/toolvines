import { defineToolTests } from '@/test-utils/tool-test-factory';
import JpgWebpConverter from './JpgWebpConverter';

defineToolTests({
  Component: JpgWebpConverter,
  toolId: 'jpg-webp-converter',
});
