import { defineToolTests } from '@/test-utils/tool-test-factory';
import QrCodeGenerator from './QrCodeGenerator';

defineToolTests({
  Component: QrCodeGenerator,
  toolId: 'qr-code-generator',
});
