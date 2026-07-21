import type { ToolManifest } from '@/lib/catalog/types';

export const pdfRotatorManifest: ToolManifest = {
  toolId: 'pdf-rotator',
  assistant: {
    title: 'Describe Rotation Requirement',
    badgeText: 'Smart Rotate Setup',
    description:
      'Specify which pages to rotate and by how much (90°, 180°, or 270°) to prefill the rotation settings automatically.',
    placeholder: 'Example: rotate all pages 90 degrees clockwise',
    hints: [
      'rotate all pages 90 degrees clockwise',
      'rotate only page 1 to landscape orientation',
      'flip all pages upside down 180 degrees',
    ],
    ctaLabel: 'Apply Rotation Setup',
  },
  presets: [
    {
      id: 'rotate-all-90cw',
      label: 'All Pages 90° Clockwise',
      description: 'Rotate every page 90 degrees to the right.',
      suggestion: { notes: 'rotate all pages 90 degrees clockwise' },
    },
    {
      id: 'rotate-all-90ccw',
      label: 'All Pages 90° Counter-Clockwise',
      description: 'Rotate every page 90 degrees to the left.',
      suggestion: { notes: 'rotate all pages 90 degrees counter-clockwise' },
    },
    {
      id: 'rotate-180',
      label: 'Flip All Pages (180°)',
      description: 'Rotate every page 180 degrees — flips the document upside down.',
      suggestion: { notes: 'rotate all pages 180 degrees to flip upside down' },
    },
    {
      id: 'rotate-landscape',
      label: 'Portrait to Landscape',
      description: 'Rotate all portrait-oriented pages to landscape.',
      suggestion: { notes: 'rotate portrait pages to landscape 90 degrees clockwise' },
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
