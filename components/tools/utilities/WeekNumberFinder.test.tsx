import { defineToolTests } from '@/test-utils/tool-test-factory';
import WeekNumberFinder from './WeekNumberFinder';

defineToolTests({
  Component: WeekNumberFinder,
  toolId: 'week-number-finder',
});
