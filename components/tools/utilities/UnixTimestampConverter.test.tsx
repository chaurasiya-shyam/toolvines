import { defineToolTests } from '@/test-utils/tool-test-factory';
import UnixTimestampConverter from './UnixTimestampConverter';

defineToolTests({
  Component: UnixTimestampConverter,
  toolId: 'unix-timestamp-converter',
});
