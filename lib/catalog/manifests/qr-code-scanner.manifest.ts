import type { ToolManifest } from '@/lib/catalog/types';

export const qrCodeScannerManifest: ToolManifest = {
  toolId: 'qr-code-scanner',
  assistant: null,
  presets: [],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
