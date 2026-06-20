import { defineToolTests } from '@/test-utils/tool-test-factory';
import CountryStatsEngine from './CountryStatsEngine';

defineToolTests({
  Component: CountryStatsEngine,
  toolId: 'country-stats',
});
