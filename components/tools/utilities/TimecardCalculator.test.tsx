import { defineToolTests } from '@/test-utils/tool-test-factory';
import TimecardCalculator from './TimecardCalculator';

defineToolTests({
  Component: TimecardCalculator,
  toolId: 'timecard-calculator',
});
