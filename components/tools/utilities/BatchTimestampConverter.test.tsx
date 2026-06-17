import { defineToolTests } from '@/test-utils/tool-test-factory';
import BatchTimestampConverter from './BatchTimestampConverter';

defineToolTests({
  Component: BatchTimestampConverter,
  toolId: 'batch-timestamp-converter',
});
