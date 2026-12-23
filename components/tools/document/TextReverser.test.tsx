import { defineToolTests } from '@/test-utils/tool-test-factory';
import TextReverser from './TextReverser';

defineToolTests({
  Component: TextReverser,
  toolId: 'text-reverser',
});
