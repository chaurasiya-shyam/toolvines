import type { ToolManifest } from '@/lib/catalog/types';

export const pdfSignatureVerifierManifest: ToolManifest = {
  toolId: 'pdf-signature-verifier',
  assistant: {
    title: 'Describe Signature Check',
    badgeText: 'Smart Signature Verification',
    description:
      'Tell us what you want to verify — whether signatures are present, whether the document was tampered after signing, or certificate details.',
    placeholder: 'Example: check if the PDF is digitally signed and untampered',
    hints: [
      'verify if this PDF has valid digital signatures',
      'check if the document was modified after signing',
      'show signer details and signing timestamp',
    ],
    ctaLabel: 'Start Verification',
  },
  presets: [
    {
      id: 'verify-integrity',
      label: 'Check Document Integrity',
      description: 'Verify that the PDF has not been tampered with after signing.',
      suggestion: { notes: 'verify document has not been modified after digital signature' },
    },
    {
      id: 'verify-signer-info',
      label: 'View Signer Details',
      description: 'Show signer name, timestamp, reason, and location from the signature.',
      suggestion: { notes: 'show signer name timestamp reason and location details' },
    },
    {
      id: 'verify-coverage',
      label: 'Signature Coverage',
      description: 'Check what percentage of the document is covered by each signature.',
      suggestion: { notes: 'check signature coverage percentage of the document' },
    },
    {
      id: 'verify-all-signatures',
      label: 'Verify All Signatures',
      description: 'Run a full verification pass on all digital signatures in the document.',
      suggestion: { notes: 'verify all digital signatures in the pdf document' },
    },
  ],
  schema: {
    applicationCategory: 'SecurityApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
