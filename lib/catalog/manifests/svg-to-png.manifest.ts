import type { ToolManifest } from '@/lib/catalog/types';

export const svgToPngManifest: ToolManifest = {
  toolId: 'svg-to-png',
  schema: {
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 5,
  },
};
