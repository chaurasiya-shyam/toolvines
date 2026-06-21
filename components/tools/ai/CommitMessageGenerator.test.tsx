import { defineToolTests } from '@/test-utils/tool-test-factory';
import CommitMessageGenerator from './CommitMessageGenerator';

defineToolTests({
  Component: CommitMessageGenerator,
  toolId: 'commit-message-generator',
});
