import type { ToolManifest } from '@/lib/catalog/types';

export const pdfProtectorManifest: ToolManifest = {
  toolId: 'pdf-protector',
  assistant: {
    title: 'Describe Password Protection',
    badgeText: 'Smart Protect Setup',
    description:
      'Tell us the type of protection needed — open password, owner password, or print/copy restrictions — to prefill the protector settings.',
    placeholder: 'Example: add a password to prevent printing and copying',
    hints: [
      'add an open password to restrict access',
      'prevent printing and copying without password',
      'set owner password to lock editing permissions',
    ],
    ctaLabel: 'Apply Protection Setup',
  },
  presets: [
    {
      id: 'protect-open-password',
      label: 'Open Password Only',
      description: 'Require a password to open and read the PDF.',
      suggestion: { notes: 'add open password to restrict who can view the pdf' },
    },
    {
      id: 'protect-no-print',
      label: 'Disable Printing',
      description: 'Allow viewing but prevent the document from being printed.',
      suggestion: { notes: 'protect pdf to disable printing permission' },
    },
    {
      id: 'protect-no-copy',
      label: 'Disable Copy & Edit',
      description: 'Prevent copying of text and editing of content.',
      suggestion: { notes: 'protect pdf to disable copy and edit permissions' },
    },
    {
      id: 'protect-full-lock',
      label: 'Full Lock (View Only)',
      description: 'Maximum protection — password required, no printing, copying, or editing.',
      suggestion: { notes: 'full protection view only no print no copy no edit' },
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
