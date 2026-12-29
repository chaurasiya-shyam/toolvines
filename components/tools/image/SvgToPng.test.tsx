import { defineToolTests } from '@/test-utils/tool-test-factory';
import SvgToPng from './SvgToPng';

defineToolTests({
  Component: SvgToPng,
  toolId: 'svg-to-png',
});
