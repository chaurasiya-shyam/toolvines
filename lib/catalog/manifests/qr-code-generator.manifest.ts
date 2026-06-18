import type { ToolManifest } from '@/lib/catalog/types';

export const qrCodeGeneratorManifest: ToolManifest = {
  toolId: 'qr-code-generator',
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
