import { defineToolTests } from '@/test-utils/tool-test-factory';
import PropertyValuationCalculator from '@/components/tools/land/PropertyValuationCalculator';

defineToolTests({
  Component: PropertyValuationCalculator,
  toolId: 'property-construction-calculators',
});
