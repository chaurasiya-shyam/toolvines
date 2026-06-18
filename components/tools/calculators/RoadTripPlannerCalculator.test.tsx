import { defineToolTests } from '@/test-utils/tool-test-factory';
import VehicleEnergyCalculators from './VehicleEnergyCalculators';

defineToolTests({
  Component: VehicleEnergyCalculators,
  toolId: 'road-trip-planner-calculator',
});
