import { defineToolTests } from '@/test-utils/tool-test-factory';
import EncodingSecurityEngine from './EncodingSecurityEngine';

defineToolTests({
  Component: EncodingSecurityEngine,
  toolId: 'password-strength-checker',
});
