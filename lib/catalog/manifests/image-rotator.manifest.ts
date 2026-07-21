import type { ToolManifest } from '@/lib/catalog/types';

export const imageRotatorManifest: ToolManifest = {
  toolId: 'image-rotator',
  assistant: {
    title: 'Describe Rotation or Flip Action',
    badgeText: 'Smart Orientation Setup',
    description:
      'Describe how you want to rotate or flip your image and the tool will apply the right transformation instantly.',
    placeholder: 'Example: rotate 90 degrees clockwise to fix sideways photo',
    hints: [
      'rotate 90 degrees clockwise',
      'flip image horizontally for mirror effect',
      'rotate 180 degrees upside down',
    ],
    ctaLabel: 'Apply Transformation',
  },
  presets: [
    {
      id: 'rotate-90-cw',
      label: 'Rotate 90° Clockwise',
      description: 'Fix a sideways photo taken in portrait mode.',
      suggestion: { notes: 'rotate:90 direction:clockwise fix sideways photo' },
    },
    {
      id: 'rotate-90-ccw',
      label: 'Rotate 90° Counter-Clockwise',
      description: 'Correct a photo rotated the wrong direction.',
      suggestion: { notes: 'rotate:-90 direction:counter-clockwise' },
    },
    {
      id: 'rotate-180',
      label: 'Rotate 180°',
      description: 'Flip an upside-down image right-side up.',
      suggestion: { notes: 'rotate:180 degrees upside down' },
    },
    {
      id: 'flip-horizontal',
      label: 'Flip Horizontal',
      description: 'Mirror an image left-to-right.',
      suggestion: { notes: 'flip:horizontal mirror image left right' },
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
