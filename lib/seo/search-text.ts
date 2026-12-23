import type { Tool } from '@/lib/catalog/types';

/** Google shows about 60 characters of a title. The layout adds " | ToolVines" (12). */
const MAX_TITLE = 48;
const MAX_DESCRIPTION = 158;

/**
 * Page titles written the way people search ("merge PDF", not "PDF Merger").
 * Tools without an entry use their own name plus a short ending that fits.
 */
export const SEARCH_TITLES: Record<string, string> = {
  // PDF
  'pdf-merger': 'Merge PDF Files Online Free – PDF Merger',
  'pdf-splitter': 'Split PDF Online Free – PDF Splitter',
  'pdf-compressor': 'Compress PDF Online Free – Reduce PDF Size',
  'pdf-page-extractor': 'Extract Pages from PDF Online Free',
  'pdf-page-remover': 'Delete Pages from PDF Online Free',
  'pdf-rotator': 'Rotate PDF Pages Online Free',
  'pdf-unlocker': 'Unlock PDF Online Free – PDF Unlocker',
  'pdf-protector': 'Password Protect PDF Online Free',
  'pdf-watermark-tool': 'Add Watermark to PDF Online Free',
  'pdf-page-numbering': 'Add Page Numbers to PDF Online Free',
  'pdf-metadata-viewer': 'View PDF Metadata Online Free',
  'pdf-ocr-tool': 'PDF OCR Online Free – Extract Text from PDF',
  'pdf-signer': 'Sign PDF Online Free – Add Your Signature',
  'word-to-pdf': 'Word to PDF Converter Online Free',
  'pdf-to-word': 'PDF to Word Converter Online Free',
  'image-to-pdf': 'Image to PDF Converter – JPG & PNG to PDF',
  'pdf-to-images': 'PDF to JPG & PNG Converter Online Free',
  // Images
  'image-compressor': 'Compress Image Online Free – JPG, PNG, WebP',
  'batch-image-compressor': 'Bulk Image Compressor – Many Photos at Once',
  'image-resizer': 'Resize Image Online Free – Image Resizer',
  'image-cropper': 'Crop Image Online Free – Image Cropper',
  'image-rotator': 'Rotate & Flip Image Online Free',
  'universal-image-converter': 'Image Converter – JPG, PNG, WebP Online Free',
  'image-collage-maker': 'Photo Collage Maker Online Free',
  'image-watermark-tool': 'Add Watermark to Photo Online Free',
  'image-background-remover': 'Remove Solid Background from Image Free',
  'image-upscaler': 'Image Upscaler – Enlarge Images Online Free',
  'image-to-text': 'Image to Text Converter – Free Online OCR',
  'image-metadata-viewer': 'Image Metadata Viewer Online Free',
  'exif-viewer': 'EXIF Viewer – See Photo Data Online Free',
  'color-palette-extractor': 'Get Color Palette from Image Online Free',
  'svg-to-png': 'SVG to PNG Converter Online Free',
  'qr-code-generator': 'Free QR Code Generator – No Sign-Up',
  'qr-code-scanner': 'QR Code Scanner Online – Camera or Image',
  'barcode-generator': 'Free Barcode Generator Online',
  'image-diff-viewer': 'Compare Two Images Online – Image Diff',
  'youtube-resizer': 'YouTube Thumbnail & Banner Resizer Free',
  'facebook-resizer': 'Resize Image for Facebook Online Free',
  'linkedin-resizer': 'Resize Image for LinkedIn Online Free',
  'twitter-resizer': 'Resize Image for X (Twitter) Online Free',
  'instagram-resizer': 'Resize Image for Instagram Online Free',
  'youtube-title-generator': 'YouTube Title Generator Online Free',
  'youtube-tag-generator': 'YouTube Tag Generator Online Free',
  'hashtag-generator': 'Hashtag Generator Online Free',
  'instagram-engagement-calculator': 'Instagram Engagement Rate Calculator',
  'tiktok-engagement-calculator': 'TikTok Engagement Rate Calculator',
  'youtube-thumbnail-downloader': 'YouTube Thumbnail Downloader Online Free',
  // Text and documents
  'word-counter-pro': 'Word Counter – Count Words Online Free',
  'character-counter': 'Character Counter Online Free',
  'case-converter': 'Case Converter – UPPER, lower, Title Case',
  'remove-duplicate-lines': 'Remove Duplicate Lines Online Free',
  'remove-extra-spaces': 'Remove Extra Spaces from Text Online Free',
  'remove-empty-lines': 'Remove Empty Lines from Text Online Free',
  'text-sorter': 'Sort Text Lines Alphabetically Online',
  'text-diff-checker': 'Compare Two Texts Online – Diff Checker',
  'find-replace-tool': 'Find and Replace Text Online Free',
  'word-document-viewer': 'Open Word Files Online – Free DOCX Viewer',
  'markdown-editor': 'Markdown Editor Online with Live Preview',
  'regex-tester': 'Regex Tester Online – Test Regular Expressions',
  // Everyday calculators
  'age-calculator': 'Age Calculator – Exact Age by Date of Birth',
  'bmi-calculator': 'BMI Calculator – Body Mass Index for Adults',
  'gpa-calculator': 'GPA Calculator Online Free',
  'cgpa-calculator': 'CGPA Calculator Online Free',
  'percentage-calculator': 'Percentage Calculator Online Free',
  'marks-percentage-calculator': 'Marks Percentage Calculator Online',
  'youtube-money-calculator': 'YouTube Money Calculator – Estimate Earnings',
  'kw-to-hp-converter': 'kW to HP Converter Online',
  'mileage-calculator': 'Mileage Calculator – km/l and MPG',
  'pregnancy-week-calculator': 'Pregnancy Week Calculator',
  // Money
  'mortgage-calculator': 'Mortgage Calculator – Monthly Payment',
  'home-loan-emi-calculator': 'Home Loan EMI Calculator Online',
  'car-loan-calculator': 'Car Loan Calculator – Monthly EMI',
  'bike-loan-calculator': 'Bike Loan EMI Calculator Online',
  'emi-calculator': 'EMI Calculator – Monthly Loan Payment',
  'sip-calculator': 'SIP Calculator – Mutual Fund Returns',
  'swp-calculator': 'SWP Calculator – Monthly Withdrawal Plan',
  'fd-calculator': 'FD Calculator – Fixed Deposit Maturity',
  'rd-calculator': 'RD Calculator – Recurring Deposit Maturity',
  'gst-calculator': 'GST Calculator – Add or Remove GST',
  'tax-calculator': 'Income Tax Calculator Online Free',
  'advanced-tax-calculator': 'India Income Tax Calculator with Deductions',
  'advanced-salary-calculator': 'In-Hand Salary Calculator – CTC to Take Home',
  'roi-calculator': 'ROI Calculator – Return on Investment',
  'invoice-generator': 'Free Invoice Generator – Download PDF',
  'quote-generator': 'Free Quotation Generator – Download PDF',
  'retirement-switch-calculator': 'Retirement Corpus Calculator',
  'advanced-wealth-calculator': 'Lumpsum, XIRR & Goal Calculator',
  // Land and building
  'land-unit-converter': 'Land Unit Converter – Acre, Bigha, Sq Ft',
  'bigha-state-converter': 'Bigha Converter – State-Wise Land Units',
  'government-revenue-tools': 'Stamp Duty & Registration Calculator',
  'construction-cost-calculator': 'House Construction Cost Calculator',
  'steel-weight-calculator': 'Steel Weight Calculator – Rebar',
  // Converters and time
  'length-converter': 'Length Converter – Metre, Feet, Inch, cm',
  'weight-converter': 'Weight Converter – kg, lb, g, oz',
  'temperature-converter': 'Temperature Converter – °C, °F, Kelvin',
  'currency-converter': 'Currency Converter – Daily Exchange Rates',
  'area-converter': 'Area Converter – Sq Ft, Sq M, Acre',
  'data-storage-converter': 'Data Storage Converter – KB, MB, GB, TB',
  'unix-timestamp-converter': 'Unix Timestamp Converter – Epoch to Date',
  'timecard-calculator': 'Time Card Calculator – Work Hours Free',
  'hijri-gregorian-converter': 'Hijri to Gregorian Date Converter',
  // Developer
  'json-formatter': 'JSON Formatter & Beautifier Online Free',
  'json-compare': 'JSON Compare – Find JSON Differences Online',
  'base64-encoder-decoder': 'Base64 Encode & Decode Online Free',
  'url-encoder': 'URL Encode & Decode Online Free',
  'jwt-decoder': 'JWT Decoder Online Free',
  'jwt-generator': 'JWT Generator Online Free',
  'uuid-generator': 'UUID Generator Online – Free GUIDs',
  'password-generator': 'Strong Password Generator Online Free',
  'password-strength-checker': 'Password Strength Checker Online',
  'aes-encryption-decryption': 'AES Encryption & Decryption Online',
  'hash-generator': 'Hash Generator – MD5, SHA-1, SHA-256',
  'color-picker': 'Color Picker Online – HEX, RGB, HSL',
  'color-contrast-checker': 'Color Contrast Checker – WCAG AA & AAA',
  'html-formatter': 'HTML Formatter & Beautifier Online',
  'css-formatter': 'CSS Formatter & Beautifier Online',
  'js-formatter': 'JavaScript Formatter Online Free',
  'sql-formatter': 'SQL Formatter Online Free',
  'annotation-viewer': 'Image Annotation Tool – YOLO, COCO, LabelMe',
  // Explore
  'satellite-tracker': 'Live Satellite Tracker – Orbit Map',
  'solar-system-explorer': '3D Solar System Explorer Online',
  'sky-at-your-birth': 'Night Sky on Your Birthday – Star Map',
  'antipode-finder': 'Antipode Map – Other Side of the World',
  'flood-simulator': 'Sea Level Rise Map & Flood Simulator',
  'country-stats': 'Compare Countries – Statistics Side by Side',
  'how-upi-works': 'How UPI Works – Interactive Explainer',
  'how-internet-works': 'How the Internet Works – Interactive Guide',
};

const ENDINGS = [' Online – Free, No Sign-Up', ' Online Free', ' – Free Online', ' – Free'];

export function getSearchTitle(tool: Pick<Tool, 'id' | 'name'>): string {
  const written = SEARCH_TITLES[tool.id];
  if (written) return written;
  if (/online|free|explainer|simulator/i.test(tool.name)) return tool.name;
  const ending = ENDINGS.find((text) => tool.name.length + text.length <= MAX_TITLE);
  return ending ? tool.name + ending : tool.name;
}

/** Cuts at the end of a sentence, or failing that a word, so the search result reads as finished text. */
export function trimDescription(text: string, max = MAX_DESCRIPTION): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const sentenceEnd = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '), /[.!?]$/.test(cut) ? cut.length - 1 : -1);
  if (sentenceEnd >= 70) return cut.slice(0, sentenceEnd + 1);
  return `${cut.slice(0, cut.lastIndexOf(' ', max - 1)).replace(/[\s,;:–—-]+$/, '')}…`;
}
