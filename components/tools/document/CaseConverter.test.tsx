import { defineToolTests } from '@/test-utils/tool-test-factory';
import CaseConverter from './CaseConverter';

defineToolTests({
  Component: CaseConverter,
  toolId: 'case-converter',
});
