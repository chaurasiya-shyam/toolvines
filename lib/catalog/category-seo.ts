export type CategoryFaqItem = {
  question: string;
  answer: string;
};

export type CategorySeoContent = {
  intro: string;
  seoDescription: string;
  faq: CategoryFaqItem[];
  relatedCategoryIds: string[];
  featuredToolIds: string[];
};

export const categorySeoContent: Record<string, CategorySeoContent> = {
  'pdf-tools': {
    intro: 'PDF workflows for merging, extracting, and preparing clean documents directly in your browser.',
    seoDescription: 'Explore PDF tools to merge files, extract selected pages, and handle document tasks quickly without installs.',
    faq: [
      {
        question: 'Can I process multiple PDFs together?',
        answer: 'Yes. ToolVines PDF workflows support multi-file tasks like merging and ordered export.',
      },
      {
        question: 'Do PDF tools work in-browser?',
        answer: 'Core PDF tools are designed for browser-first processing with practical limits shown on each tool page.',
      },
    ],
    relatedCategoryIds: ['document-tools', 'utilities'],
    featuredToolIds: ['pdf-merger', 'pdf-page-extractor'],
  },
  'image-tools': {
    intro: 'Resize and compress image files quickly for web, forms, and social uploads with clear controls.',
    seoDescription: 'Use image tools to resize dimensions, compress file size, and optimize visuals for faster sharing.',
    faq: [
      {
        question: 'Which image formats are supported?',
        answer: 'Image tools support JPG, PNG, and WEBP for common optimization and resize workflows.',
      },
      {
        question: 'Can I target a specific size in KB?',
        answer: 'Yes. Dedicated image-to-KB landing workflows are available for common target sizes.',
      },
    ],
    relatedCategoryIds: ['utilities', 'document-tools'],
    featuredToolIds: ['image-resizer', 'image-compressor'],
  },
  'document-tools': {
    intro: 'Document text utilities for cleanup, counting, and formatting when handling raw copied content.',
    seoDescription: 'Explore document tools to clean extracted text, analyze writing length, and prep content for publishing.',
    faq: [
      {
        question: 'Can I clean text copied from PDFs?',
        answer: 'Yes. Document text cleaner helps normalize spacing and remove copy artifacts from pasted text.',
      },
      {
        question: 'Does word counting include characters and reading time?',
        answer: 'Yes. Word counter includes words, characters, and quick readability metrics.',
      },
    ],
    relatedCategoryIds: ['pdf-tools', 'utilities'],
    featuredToolIds: ['doc-text-cleaner', 'word-counter-pro'],
  },
  'ai-tools': {
    intro: 'AI-assisted writing and summarization workflows for productivity-focused content tasks.',
    seoDescription: 'Discover AI tools for summarization and rewriting, with guided interfaces and evolving capabilities.',
    faq: [
      {
        question: 'Are AI tools available now?',
        answer: 'Some AI tools are currently marked Coming Soon while underlying quality and safeguards are finalized.',
      },
      {
        question: 'Will AI workflows support tone and summary controls?',
        answer: 'Yes. Planned AI workflows include preset controls for output tone and concise summaries.',
      },
    ],
    relatedCategoryIds: ['document-tools', 'utilities'],
    featuredToolIds: ['ai-text-summarizer', 'ai-paragraph-rewriter'],
  },
  calculators: {
    intro: 'Daily-use calculators for age, BMI, and other quick numeric decisions.',
    seoDescription: 'Use calculators for reliable date and health computations with simple, responsive interfaces.',
    faq: [
      {
        question: 'Are calculator results immediate?',
        answer: 'Yes. Calculator tools update quickly and are optimized for mobile and desktop interactions.',
      },
      {
        question: 'Do I need an account to use calculators?',
        answer: 'No. Calculators are available without account creation.',
      },
    ],
    relatedCategoryIds: ['utilities', 'document-tools'],
    featuredToolIds: ['age-calculator', 'bmi-calculator'],
  },
  utilities: {
    intro: 'Developer and workflow utilities for quick formatting, conversion, and helper tasks.',
    seoDescription: 'Browse utility tools for JSON formatting, URL encoding, and practical data conversion workflows.',
    faq: [
      {
        question: 'Are utility tools browser-based?',
        answer: 'Yes. Utilities are designed for direct browser usage and fast iteration.',
      },
      {
        question: 'Can I use utility tools for API debugging?',
        answer: 'Yes. JSON formatter and URL encoder are particularly useful in API and query-string workflows.',
      },
    ],
    relatedCategoryIds: ['image-tools', 'document-tools'],
    featuredToolIds: ['json-formatter', 'url-encoder', 'temperature-converter'],
  },
};

export function getCategorySeoContent(categoryId: string) {
  return categorySeoContent[categoryId] ?? null;
}
