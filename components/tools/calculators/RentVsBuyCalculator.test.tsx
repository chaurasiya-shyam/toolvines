import { defineToolTests } from '@/test-utils/tool-test-factory';
import PropertyConstructionCalculators from './PropertyConstructionCalculators';

defineToolTests({
  Component: PropertyConstructionCalculators,
  toolId: 'rent-vs-buy-calculator',
});
