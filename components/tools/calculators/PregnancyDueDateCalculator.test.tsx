import { defineToolTests } from '@/test-utils/tool-test-factory';
import HealthFamilyCalculators from '@/components/tools/calculators/HealthFamilyCalculators';

defineToolTests({
  Component: HealthFamilyCalculators,
  toolId: 'pregnancy-due-date-calculator',
});
