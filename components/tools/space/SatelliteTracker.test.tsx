import { defineToolTests } from '@/test-utils/tool-test-factory';
import SatelliteTracker from './SatelliteTracker';

defineToolTests({
  Component: SatelliteTracker,
  toolId: 'satellite-tracker',
});
