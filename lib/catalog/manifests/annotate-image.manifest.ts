import type { ToolManifest } from '@/lib/catalog/types';

export const annotateImageManifest: ToolManifest = {
  toolId: 'annotate-image',
  schema: {
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 6,
  },
};
