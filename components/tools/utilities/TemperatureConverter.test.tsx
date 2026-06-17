import { defineToolTests } from '@/test-utils/tool-test-factory';
import TemperatureConverter from './TemperatureConverter';

defineToolTests({
  Component: TemperatureConverter,
  toolId: 'temperature-converter',
});
