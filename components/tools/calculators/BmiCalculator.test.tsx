import { defineToolTests } from '@/test-utils/tool-test-factory';
import BmiCalculator from './BmiCalculator';

defineToolTests({
  Component: BmiCalculator,
  toolId: 'bmi-calculator',
});
