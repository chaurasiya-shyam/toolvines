import { defineToolTests } from '@/test-utils/tool-test-factory';
import EducationCalculators from '@/components/tools/calculators/EducationCalculators';

defineToolTests({
  Component: EducationCalculators,
  toolId: 'attendance-calculator',
});
