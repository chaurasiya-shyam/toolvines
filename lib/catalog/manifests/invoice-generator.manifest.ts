import type { ToolManifest } from '@/lib/catalog/types';

export const invoiceGeneratorManifest: ToolManifest = {
  toolId: 'invoice-generator',
  assistant: null,
  presets: [],
  schema: {
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 5,
  },
};
