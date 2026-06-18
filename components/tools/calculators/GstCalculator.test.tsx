import { defineToolTests } from '@/test-utils/tool-test-factory';
import GstCalculator from '@/components/tools/finance/GstCalculator';

defineToolTests({
  Component: GstCalculator,
  toolId: 'gst-calculator',
});
