import { defineToolTests } from '@/test-utils/tool-test-factory';
import HealthFamilyCalculators from './HealthFamilyCalculators';

defineToolTests({
  Component: HealthFamilyCalculators,
  toolId: 'protein-intake-calculator',
});
