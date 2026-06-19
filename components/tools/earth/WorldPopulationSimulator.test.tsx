import { defineToolTests } from '@/test-utils/tool-test-factory';
import WorldPopulationSimulator from './WorldPopulationSimulator';

defineToolTests({
  Component: WorldPopulationSimulator,
  toolId: 'world-population-simulator',
});
