import { defineToolTests } from '@/test-utils/tool-test-factory';
import WordCounter from './WordCounter';

defineToolTests({
  Component: WordCounter,
  toolId: 'reading-time-calculator',
});
