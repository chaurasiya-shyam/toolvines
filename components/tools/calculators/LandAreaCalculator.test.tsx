import { defineToolTests } from '@/test-utils/tool-test-factory';
import LandAreaCalculator from '@/components/tools/land/LandAreaCalculator';

defineToolTests({
  Component: LandAreaCalculator,
  toolId: 'land-area-calculator',
});
