import { defineToolTests } from '@/test-utils/tool-test-factory';
import MilitaryTimeConverter from './MilitaryTimeConverter';

defineToolTests({
  Component: MilitaryTimeConverter,
  toolId: 'military-time-converter',
});
