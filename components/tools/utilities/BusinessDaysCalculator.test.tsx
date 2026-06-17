import { defineToolTests } from '@/test-utils/tool-test-factory';
import BusinessDaysCalculator from './BusinessDaysCalculator';

defineToolTests({
  Component: BusinessDaysCalculator,
  toolId: 'business-days-calculator',
});
