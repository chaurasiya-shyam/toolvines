import { getToolById } from '@/lib/catalog/helpers';

/**
 * Which tools a visitor can switch between from a tool page.
 * This is the only place that lists them: tool components never draw their own tool menu.
 */
type FamilyDefinition = {
  title: string;
  groups: ReadonlyArray<readonly [label: string, toolIds: readonly string[]]>;
};

export const TOOL_FAMILIES: readonly FamilyDefinition[] = [
  {
    title: 'AI tools',
    groups: [
      ['Writing', ['ai-text-summarizer', 'ai-paragraph-rewriter', 'ai-email-writer', 'ai-cover-letter-generator', 'blog-title-generator', 'meta-description-generator', 'prompt-generator']],
      ['Work', ['meeting-notes-summarizer', 'ai-job-description-generator', 'ai-sop-generator', 'user-story-generator']],
      ['Code and data', ['excel-formula-generator', 'sql-query-generator', 'bash-command-generator', 'commit-message-generator', 'ai-documentation-generator', 'readme-generator']],
    ],
  },
  {
    title: 'Health calculators',
    groups: [
      ['Body', ['bmi-calculator', 'body-fat-calculator', 'ideal-weight-calculator']],
      ['Food and water', ['calorie-calculator', 'bmr-calculator', 'protein-intake-calculator', 'water-intake-calculator']],
      ['Pregnancy', ['pregnancy-due-date-calculator', 'pregnancy-week-calculator', 'ovulation-calculator']],
    ],
  },
  {
    title: 'Study calculators',
    groups: [['Marks and grades', ['percentage-calculator', 'marks-percentage-calculator', 'gpa-calculator', 'cgpa-calculator', 'grade-calculator', 'attendance-calculator', 'rank-predictor']]],
  },
  {
    title: 'Property calculators',
    groups: [
      ['Buying a home', ['home-loan-emi-calculator', 'mortgage-calculator', 'down-payment-calculator', 'rent-vs-buy-calculator', 'government-revenue-tools', 'property-tax-calculator']],
      ['Investing in property', ['rental-yield-calculator', 'property-appreciation-calculator']],
      ['Land', ['land-area-calculator', 'land-unit-converter', 'bigha-state-converter', 'property-construction-calculators', 'survey-gis-tools']],
    ],
  },
  {
    title: 'Construction calculators',
    groups: [
      ['Budget', ['construction-cost-calculator', 'home-renovation-calculator', 'interior-cost-calculator']],
      ['Materials', ['concrete-calculator', 'cement-calculator', 'sand-calculator', 'aggregate-calculator', 'brick-calculator', 'steel-weight-calculator', 'plaster-calculator', 'tile-calculator', 'paint-calculator', 'excavation-calculator']],
    ],
  },
  {
    title: 'Vehicle calculators',
    groups: [
      ['Buying', ['car-loan-calculator', 'bike-loan-calculator', 'car-affordability-calculator', 'vehicle-depreciation-calculator']],
      ['Running costs', ['fuel-cost-calculator', 'mileage-calculator', 'road-trip-planner-calculator', 'ev-charging-cost-calculator', 'ev-savings-calculator']],
    ],
  },
  {
    title: 'Home energy calculators',
    groups: [['Power at home', ['power-consumption-calculator', 'solar-panel-calculator', 'battery-backup-calculator', 'inverter-calculator', 'ups-calculator']]],
  },
  {
    title: 'Loan and savings calculators',
    groups: [
      ['Loans', ['emi-calculator', 'loan-eligibility-calculator']],
      ['Saving and investing', ['sip-calculator', 'swp-calculator', 'fd-calculator', 'rd-calculator', 'compound-interest-calculator', 'cagr-calculator', 'inflation-calculator', 'advanced-wealth-calculator', 'retirement-switch-calculator']],
    ],
  },
  {
    title: 'Salary and tax calculators',
    groups: [['Pay and tax', ['advanced-salary-calculator', 'advanced-tax-calculator', 'salary-calculator', 'gst-calculator', 'payroll-benefits-calculator', 'freelancer-business-tax-calculator']]],
  },
  {
    title: 'Business calculators',
    groups: [
      ['Selling online', ['amazon-fee-calculator', 'flipkart-fee-calculator', 'shopify-profit-calculator', 'marketplace-fee-calculator', 'shipping-cost-calculator']],
      ['Pricing and profit', ['product-margin-calculator', 'selling-price-calculator', 'break-even-calculator', 'roi-calculator', 'commission-calculator']],
      ['Startup', ['burn-rate-calculator', 'profit-forecast-calculator', 'saas-pricing-calculator', 'cac-ltv-calculator', 'business-valuation-calculator']],
      ['Paperwork', ['invoice-generator', 'quote-generator']],
    ],
  },
  {
    title: 'Creator and ad tools',
    groups: [
      ['YouTube', ['youtube-title-generator', 'youtube-tag-generator', 'youtube-thumbnail-downloader', 'youtube-money-calculator', 'thumbnail-aspect-ratio-calculator']],
      ['Social media', ['hashtag-generator', 'instagram-engagement-calculator', 'tiktok-engagement-calculator', 'influencer-rate-calculator']],
      ['Advertising', ['cpm-calculator', 'ctr-calculator', 'roas-calculator']],
    ],
  },
  {
    title: 'Unit converters',
    groups: [
      ['Everyday', ['length-converter', 'weight-converter', 'temperature-converter', 'volume-converter', 'area-converter', 'speed-converter', 'currency-converter', 'fuel-economy-converter', 'data-storage-converter']],
      ['Science and engineering', ['pressure-converter', 'energy-converter', 'power-converter', 'torque-converter', 'density-converter', 'frequency-converter', 'angle-converter']],
    ],
  },
  {
    title: 'Date and time tools',
    groups: [
      ['Dates', ['age-calculator', 'days-countdown-timer', 'business-days-calculator', 'week-number-finder', 'leap-year-checker', 'hijri-gregorian-converter']],
      ['Time', ['time-duration-calculator', 'timecard-calculator', 'decimal-time-converter', 'military-time-converter', 'unix-timestamp-converter', 'batch-timestamp-converter']],
      ['Time zones', ['world-clock', 'meeting-timezone-coordinator', 'flight-jetlag-optimizer']],
    ],
  },
  {
    title: 'PDF tools',
    groups: [
      ['Organise', ['pdf-merger', 'pdf-splitter', 'pdf-page-extractor', 'pdf-page-remover', 'pdf-rotator', 'pdf-page-numbering']],
      ['Convert', ['pdf-to-word', 'word-to-pdf', 'pdf-to-images', 'image-to-pdf', 'pdf-ocr-tool']],
      ['Edit and protect', ['pdf-compressor', 'pdf-signer', 'pdf-watermark-tool', 'pdf-protector', 'pdf-unlocker', 'pdf-metadata-viewer']],
    ],
  },
  {
    title: 'Image tools',
    groups: [
      ['Edit', ['image-compressor', 'image-resizer', 'image-cropper', 'image-rotator', 'image-background-remover', 'image-upscaler', 'annotate-image', 'image-watermark-tool', 'image-collage-maker', 'screenshot-mockup-suite']],
      ['Social sizes', ['social-media-resizer', 'instagram-resizer', 'facebook-resizer', 'youtube-resizer', 'linkedin-resizer', 'twitter-resizer']],
      ['Convert and inspect', ['universal-image-converter', 'svg-to-png', 'image-to-text', 'color-palette-extractor', 'image-metadata-viewer', 'exif-viewer', 'image-diff-viewer']],
      ['Codes', ['qr-code-generator', 'qr-code-scanner', 'barcode-generator']],
    ],
  },
  {
    title: 'Text tools',
    groups: [
      ['Count and compare', ['word-counter-pro', 'character-counter', 'text-diff-checker']],
      ['Clean and change', ['doc-text-cleaner', 'case-converter', 'find-replace-tool', 'remove-duplicate-lines', 'text-sorter', 'text-reverser', 'slug-generator', 'lorem-ipsum-generator']],
      ['Documents', ['markdown-editor', 'markdown-to-html', 'html-to-markdown', 'word-document-viewer', 'regex-tester']],
    ],
  },
  {
    title: 'JSON and data tools',
    groups: [
      ['Work with JSON', ['json-formatter', 'json-viewer', 'json-validator', 'json-minifier', 'json-compare', 'json-merge', 'json-patch-generator', 'json-search', 'json-flatten', 'json-unflatten', 'json-escape', 'json-unescape', 'json-key-extractor', 'json-array-tool']],
      ['Convert', ['json-to-csv', 'csv-to-json', 'json-to-excel', 'excel-to-json', 'json-to-yaml', 'yaml-to-json', 'json-to-xml', 'xml-to-json']],
      ['Make code', ['json-to-typescript', 'json-to-zod', 'json-schema-generator', 'json-to-graphql', 'json-to-prisma', 'json-to-python', 'json-to-java', 'json-to-csharp', 'json-to-go', 'json-to-rust']],
    ],
  },
  {
    title: 'Image dataset tools',
    groups: [['Labels', ['annotation-viewer', 'coco-to-yolo', 'yolo-to-coco', 'labelme-to-yolo', 'yolo-to-labelme', 'coco-validator', 'yolo-validator', 'dataset-merger']]],
  },
  {
    title: 'Developer tools',
    groups: [
      ['Format and check', ['js-formatter', 'css-formatter', 'html-formatter', 'sql-formatter', 'xml-formatter', 'xml-validator', 'yaml-validator', 'csv-viewer', 'csv-formatter']],
      ['Security', ['password-generator', 'password-strength-checker', 'hash-generator', 'sha256-generator', 'md5-generator', 'hmac-generator', 'aes-encryption-decryption', 'jwt-decoder', 'jwt-generator', 'uuid-generator']],
      ['Web and API', ['url-encoder', 'url-parser', 'base64-encoder-decoder', 'curl-generator', 'api-request-builder', 'http-header-parser', 'user-agent-parser']],
    ],
  },
  {
    title: 'CSS and colour tools',
    groups: [
      ['Colour', ['color-picker', 'color-contrast-checker', 'css-gradient-generator']],
      ['Effects', ['css-box-shadow-generator', 'glassmorphism-generator', 'neumorphism-generator', 'css-animation-generator', 'css-button-generator']],
      ['Layout and shapes', ['flexbox-playground', 'css-grid-generator', 'svg-blob-generator', 'svg-wave-generator']],
    ],
  },
  {
    title: 'Space and Earth',
    groups: [
      ['Space', ['solar-system-explorer', 'satellite-tracker', 'sky-at-your-birth', 'birthday-universe-explorer', 'rocket-launch-simulator']],
      ['Earth', ['earth-day-night-simulator', 'antipode-finder', 'world-population-simulator', 'country-stats', 'earth-history-timeline']],
      ['What if', ['what-if-earth-stopped-spinning', 'what-if-moon-disappeared', 'what-if-gravity-doubled', 'what-if-earth-was-twice-bigger', 'what-if-humans-lived-200-years', 'what-if-dinosaurs-never-went-extinct']],
    ],
  },
  {
    title: 'How things work',
    groups: [['Explainers', ['how-internet-works', 'how-https-works', 'how-gps-works', 'how-upi-works', 'how-cloud-computing-works', 'how-banks-create-money', 'human-body-explorer', 'life-timeline-simulator', 'random-curiosity-generator']]],
  },
];

export type ToolFamilyMenu = {
  title: string;
  groups: { label: string; items: { id: string; name: string }[] }[];
};

/** The switch menu for one tool, with display names filled in. */
export function getToolFamilyMenu(toolId: string): ToolFamilyMenu | null {
  const family = TOOL_FAMILIES.find((entry) => entry.groups.some(([, ids]) => ids.includes(toolId)));
  if (!family) return null;

  return {
    title: family.title,
    groups: family.groups.map(([label, ids]) => ({
      label,
      items: ids.flatMap((id) => {
        const tool = getToolById(id);
        return tool ? [{ id, name: tool.name }] : [];
      }),
    })),
  };
}
