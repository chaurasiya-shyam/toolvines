import type { ToolManifest } from '@/lib/catalog/types';

export const colorPaletteExtractorManifest: ToolManifest = {
  toolId: 'color-palette-extractor',
  assistant: {
    title: 'Describe Your Color Extraction Goal',
    badgeText: 'Smart Palette Setup',
    description:
      'Describe how many colors to extract and what the palette will be used for — branding, design, or UI — to prefill extraction settings.',
    placeholder: 'Example: extract 5 dominant brand colors from a logo for CSS use',
    hints: [
      'extract 5 dominant colors for brand palette',
      'get 10 colors from a photo for design inspiration',
      'extract hex codes from logo for brand stylesheet',
    ],
    ctaLabel: 'Extract Color Palette',
  },
  presets: [
    {
      id: 'brand-palette-5',
      label: 'Brand Palette (5 Colors)',
      description: 'Extract the 5 most dominant colors — ideal for branding.',
      suggestion: { notes: 'extract:5 dominant brand colors hex codes palette' },
    },
    {
      id: 'design-palette-10',
      label: 'Design Palette (10 Colors)',
      description: 'Extract 10 colors for rich design inspiration.',
      suggestion: { notes: 'extract:10 colors design inspiration palette' },
    },
    {
      id: 'minimal-palette-3',
      label: 'Minimal Palette (3 Colors)',
      description: 'Quick 3-color dominant palette for simple UI themes.',
      suggestion: { notes: 'extract:3 dominant colors minimal ui theme palette' },
    },
  ],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
