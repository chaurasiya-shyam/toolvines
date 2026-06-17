import { defineToolTests } from '@/test-utils/tool-test-factory';
import HijriGregorianConverter from './HijriGregorianConverter';

defineToolTests({
  Component: HijriGregorianConverter,
  toolId: 'hijri-gregorian-converter',
});
