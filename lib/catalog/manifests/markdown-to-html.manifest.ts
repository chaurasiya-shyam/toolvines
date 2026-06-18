import type { ToolManifest } from '@/lib/catalog/types';

export const markdownToHtmlManifest: ToolManifest = {
  toolId: 'markdown-to-html',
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
