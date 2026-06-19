import { defineToolTests } from '@/test-utils/tool-test-factory';
import EarthDayNightSimulator from './EarthDayNightSimulator';

defineToolTests({
  Component: EarthDayNightSimulator,
  toolId: 'earth-day-night-simulator',
});
