import type { ToolManifest } from '@/lib/catalog/types';

export const pdfMetadataViewerManifest: ToolManifest = {
  toolId: 'pdf-metadata-viewer',
  assistant: {
    title: 'Describe What to Inspect',
    badgeText: 'Smart Metadata Lookup',
    description:
      'Tell us what PDF information you are looking for — author, creation date, software used, or security settings — to highlight the right fields.',
    placeholder: 'Example: check who created this PDF and when it was last modified',
    hints: [
      'check the author and creation date of the pdf',
      'view what software was used to create this pdf',
      'inspect pdf security and encryption settings',
    ],
    ctaLabel: 'Inspect Metadata',
  },
  presets: [
    {
      id: 'meta-author-date',
      label: 'Author & Dates',
      description: 'View the author name, creation date, and last modified date.',
      suggestion: { notes: 'show author creation date and modification date metadata' },
    },
    {
      id: 'meta-software',
      label: 'Software & Producer',
      description: 'Identify which application created or exported this PDF.',
      suggestion: { notes: 'show creator software and producer tool metadata' },
    },
    {
      id: 'meta-security',
      label: 'Security & Permissions',
      description: 'Check encryption level, open password status, and permission flags.',
      suggestion: { notes: 'show security encryption and permissions metadata' },
    },
    {
      id: 'meta-full',
      label: 'Full Metadata Report',
      description: 'Display all available metadata fields including XMP and document info.',
      suggestion: { notes: 'show all available metadata fields full report' },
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
