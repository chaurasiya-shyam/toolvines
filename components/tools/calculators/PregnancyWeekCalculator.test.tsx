import { defineToolTests } from '@/test-utils/tool-test-factory';
import HealthFamilyCalculators from './HealthFamilyCalculators';

defineToolTests({
  Component: HealthFamilyCalculators,
  toolId: 'pregnancy-week-calculator',
});
