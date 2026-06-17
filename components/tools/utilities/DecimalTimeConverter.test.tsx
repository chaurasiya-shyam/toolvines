import { defineToolTests } from '@/test-utils/tool-test-factory';
import DecimalTimeConverter from './DecimalTimeConverter';

defineToolTests({
  Component: DecimalTimeConverter,
  toolId: 'decimal-time-converter',
});
