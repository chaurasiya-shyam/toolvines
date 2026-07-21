import type { ToolManifest } from '@/lib/catalog/types';

export const imageMetadataViewerManifest: ToolManifest = {
  toolId: 'image-metadata-viewer',
  assistant: {
    title: 'Describe What to Inspect',
    badgeText: 'Smart Metadata Inspector',
    description:
      'Describe what image information you need — dimensions, format, file size, or full metadata — to quickly focus the viewer on relevant fields.',
    placeholder: 'Example: check dimensions and file size of a JPG image',
    hints: [
      'check image resolution and dimensions',
      'verify file size and format type',
      'inspect full metadata including color profile',
    ],
    ctaLabel: 'Inspect Metadata',
  },
  presets: [
    {
      id: 'dimensions-check',
      label: 'Dimensions Check',
      description: 'View pixel width, height, and aspect ratio of the image.',
      suggestion: { notes: 'focus:dimensions check image width height aspect ratio' },
    },
    {
      id: 'file-info',
      label: 'File & Format Info',
      description: 'Inspect file size, MIME type, and compression format.',
      suggestion: { notes: 'focus:file-info check image file size format mime type' },
    },
    {
      id: 'full-metadata',
      label: 'Full Metadata Scan',
      description: 'View all available image metadata including color profile and bit depth.',
      suggestion: { notes: 'focus:full full image metadata scan color profile bit depth' },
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
