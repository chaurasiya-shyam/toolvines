import { defineToolTests } from '@/test-utils/tool-test-factory';
import BarcodeGenerator from './BarcodeGenerator';

defineToolTests({
  Component: BarcodeGenerator,
  toolId: 'barcode-generator',
});
