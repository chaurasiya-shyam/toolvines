export interface CategoryFilter {
  label: string;
  keyword: string;
}

export const CATEGORY_FILTERS: Record<string, CategoryFilter[]> = {
  'image-tools': [
    { label: 'All', keyword: '' },
    { label: 'Resize', keyword: 'resize' },
    { label: 'Compress', keyword: 'compress' },
    { label: 'Convert', keyword: 'convert' },
    { label: 'Edit & Crop', keyword: 'crop' },
    { label: 'AI Tools', keyword: 'ai' },
  ],
  'pdf-tools': [
    { label: 'All', keyword: '' },
    { label: 'Merge & Split', keyword: 'merge' },
    { label: 'Convert', keyword: 'to' },
    { label: 'Extract & Compress', keyword: 'extractor' },
  ],
  'document-tools': [
    { label: 'All', keyword: '' },
    { label: 'Clean & Format', keyword: 'cleaner' },
    { label: 'Count & Check', keyword: 'counter' },
    { label: 'Convert Case', keyword: 'converter' },
  ],
  'ai-tools': [
    { label: 'All', keyword: '' },
    { label: 'Text & Writing', keyword: 'writer' },
    { label: 'Vision & Image', keyword: 'image' },
    { label: 'Code & Dev', keyword: 'code' },
  ],
  calculators: [
    { label: 'All', keyword: '' },
    { label: 'Date & Time', keyword: 'age' },
    { label: 'Health & Body', keyword: 'bmi' },
    { label: 'Math & Percent', keyword: 'percentage' },
  ],
  'finance-calculators': [
    { label: 'All', keyword: '' },
    { label: 'Loans & EMI', keyword: 'emi' },
    { label: 'Investment & SIP', keyword: 'sip' },
    { label: 'Deposits', keyword: 'fd' },
    { label: 'Tax & Salary', keyword: 'salary' },
  ],
  'developer-tools': [
    { label: 'All', keyword: '' },
    { label: 'JSON Tools', keyword: 'json' },
    { label: 'Encoding & Base64', keyword: 'encoder' },
    { label: 'Security & Hash', keyword: 'hash' },
    { label: 'Generators', keyword: 'generator' },
  ],
  'land-measurement-tools': [
    { label: 'All', keyword: '' },
    { label: 'Unit Converters', keyword: 'converter' },
    { label: 'Calculators', keyword: 'calculator' },
  ],
  'space-astronomy-tools': [
    { label: 'All', keyword: '' },
    { label: 'Satellites & Orbit', keyword: 'satellite' },
    { label: 'Universe & Solar', keyword: 'universe' },
  ],
  'earth-simulation-tools': [
    { label: 'All', keyword: '' },
    { label: 'Simulators', keyword: 'simulator' },
    { label: 'Maps & Antipode', keyword: 'map' },
  ],
  utilities: [
    { label: 'All', keyword: '' },
    { label: 'Time & Clock', keyword: 'clock' },
    { label: 'Converters', keyword: 'converter' },
    { label: 'Timers', keyword: 'timer' },
  ],
};
