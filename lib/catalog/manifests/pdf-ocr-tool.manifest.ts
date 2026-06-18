import type { ToolManifest } from '@/lib/catalog/types';

export const pdfOcrToolManifest: ToolManifest = {
  toolId: 'pdf-ocr-tool',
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
