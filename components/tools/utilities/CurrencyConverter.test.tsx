import { defineToolTests } from '@/test-utils/tool-test-factory';
import CurrencyConverter from './CurrencyConverter';

defineToolTests({
  Component: CurrencyConverter,
  toolId: 'currency-converter',
});
