import { defineToolTests } from '@/test-utils/tool-test-factory';
import UniversalLandUnitConverter from '@/components/tools/land/UniversalLandUnitConverter';

defineToolTests({
  Component: UniversalLandUnitConverter,
  toolId: 'land-unit-converter',
});
