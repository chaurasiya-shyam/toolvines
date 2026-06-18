import { defineToolTests } from '@/test-utils/tool-test-factory';
import QrCodeScanner from './QrCodeScanner';

defineToolTests({
  Component: QrCodeScanner,
  toolId: 'qr-code-scanner',
});
