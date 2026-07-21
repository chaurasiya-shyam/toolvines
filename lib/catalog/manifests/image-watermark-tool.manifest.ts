import type { ToolManifest } from '@/lib/catalog/types';

export const imageWatermarkToolManifest: ToolManifest = {
  toolId: 'image-watermark-tool',
  assistant: {
    title: 'Describe Your Watermark',
    badgeText: 'Smart Watermark Setup',
    description:
      'Describe the watermark text, placement, opacity, and style to automatically configure your watermark overlay settings.',
    placeholder: 'Example: add white text watermark bottom right 50% opacity',
    hints: [
      'diagonal stamp text 30% opacity across full image',
      'bottom right corner logo watermark',
      'white copyright text centered at bottom',
    ],
    ctaLabel: 'Apply Watermark Settings',
  },
  presets: [
    {
      id: 'corner-text',
      label: 'Corner Text Mark',
      description: 'Subtle text watermark in the bottom-right corner.',
      suggestion: { notes: 'watermark:text position:bottom-right opacity:60' },
    },
    {
      id: 'diagonal-stamp',
      label: 'Diagonal Stamp',
      description: 'Bold diagonal watermark across the entire image.',
      suggestion: { notes: 'watermark:text position:center angle:45 opacity:30 diagonal stamp' },
    },
    {
      id: 'centered-copyright',
      label: 'Centered Copyright',
      description: 'Copyright text centered at the bottom of the image.',
      suggestion: { notes: 'watermark:text position:bottom-center opacity:70 copyright' },
    },
    {
      id: 'logo-overlay',
      label: 'Logo Overlay',
      description: 'Place a logo image in the top-left corner at 80% opacity.',
      suggestion: { notes: 'watermark:logo position:top-left opacity:80' },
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
