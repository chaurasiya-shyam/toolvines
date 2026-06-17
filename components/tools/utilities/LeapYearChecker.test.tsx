import { defineToolTests } from '@/test-utils/tool-test-factory';
import LeapYearChecker from './LeapYearChecker';

defineToolTests({
  Component: LeapYearChecker,
  toolId: 'leap-year-checker',
});
