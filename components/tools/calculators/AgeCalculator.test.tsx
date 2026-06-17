import { defineToolTests } from '@/test-utils/tool-test-factory';
import AgeCalculator from './AgeCalculator';

defineToolTests({
  Component: AgeCalculator,
  toolId: 'age-calculator',
});
