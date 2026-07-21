import type { ToolManifest } from '@/lib/catalog/types';

export const powerConsumptionCalculatorManifest: ToolManifest = {
  toolId: 'power-consumption-calculator',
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
