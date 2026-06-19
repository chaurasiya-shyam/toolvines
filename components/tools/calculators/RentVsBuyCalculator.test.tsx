import { defineToolTests } from '@/test-utils/tool-test-factory';
import RentVsBuySimulator from './RentVsBuySimulator';

defineToolTests({
  Component: RentVsBuySimulator,
  toolId: 'rent-vs-buy-calculator',
});
