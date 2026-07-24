export type ToolIntentAlias = {
  slug: string;
  canonicalToolId: string;
  title: string;
  description: string;
  query?: Record<string, string>;
};

const staticAliases: ToolIntentAlias[] = [
  {
    slug: 'photo-collage-maker',
    canonicalToolId: 'image-collage-maker',
    title: 'Photo Collage Maker Online',
    description: 'Create photo collages with 1x1 to 4x4 layouts, spacing controls, and instant browser-based download.',
  },
  {
    slug: 'image-grid-maker',
    canonicalToolId: 'image-collage-maker',
    title: 'Image Grid Maker Online',
    description: 'Build image grid collages with custom rows, columns, spacing, and output format in seconds.',
  },
  {
    slug: 'jpg-to-pdf',
    canonicalToolId: 'image-to-pdf',
    title: 'JPG to PDF Converter Online',
    description: 'Convert JPG images to PDF with ordering controls and one-click download.',
    query: { format: 'jpeg' },
  },
  {
    slug: 'png-to-pdf',
    canonicalToolId: 'image-to-pdf',
    title: 'PNG to PDF Converter Online',
    description: 'Convert PNG files into a clean PDF document directly in your browser.',
    query: { format: 'png' },
  },
  {
    slug: 'images-to-pdf',
    canonicalToolId: 'image-to-pdf',
    title: 'Images to PDF Converter Online',
    description: 'Combine multiple images into one PDF with reorder support and fast browser-side processing.',
  },
  {
    slug: 'pdf-to-jpg',
    canonicalToolId: 'pdf-to-images',
    title: 'PDF to JPG Converter Online',
    description: 'Convert PDF pages to JPG images and download all pages as a ZIP file.',
    query: { format: 'jpeg' },
  },
  {
    slug: 'pdf-to-png',
    canonicalToolId: 'pdf-to-images',
    title: 'PDF to PNG Converter Online',
    description: 'Extract PDF pages as high-quality PNG images with page range controls.',
    query: { format: 'png' },
  },
  {
    slug: 'pdf-pages-to-images',
    canonicalToolId: 'pdf-to-images',
    title: 'Convert PDF Pages to Images',
    description: 'Convert selected PDF pages into image files and export as ZIP.',
  },
  {
    slug: 'free-biodata-maker',
    canonicalToolId: 'biodata-maker',
    title: 'Free Marriage Biodata Maker Online without Watermark',
    description: 'Create beautiful, print-ready Indian marriage biodata documents online. Choose premium traditional/modern layouts, type in English or Hindi, and download vector PDFs watermark-free.',
  },
  {
    slug: 'marriage-biodata-maker-free',
    canonicalToolId: 'biodata-maker',
    title: 'Marriage Biodata Maker Online - Free Format Templates',
    description: 'Build your marriage biodata instantly with free templates. Zero watermark, high-res PDF downloads, and easy Hindi translation options included.',
  },
  {
    slug: 'free-resume-builder',
    canonicalToolId: 'resume-builder',
    title: 'Free ATS Resume Builder Online without Watermark',
    description: 'Create ATS-compliant resumes and CVs online. Use AI-assisted bullet point generation, premium templates, and download vector PDFs for free.',
  },
  {
    slug: 'trim-video-online-free',
    canonicalToolId: 'video-editor',
    title: 'Trim Video Online Free - Fast Browser Cut',
    description: 'Trim and cut video clips locally in your browser. Fast, secure, and no watermark.',
    query: { tab: 'library' },
  },
  {
    slug: 'crop-video-online',
    canonicalToolId: 'video-editor',
    title: 'Crop Video Online - Resize Aspect Ratio Free',
    description: 'Crop and resize video aspect ratio (16:9, 9:16, 1:1) online. Private client-side processing.',
    query: { tab: 'library' },
  },
  {
    slug: 'video-to-mp3',
    canonicalToolId: 'video-editor',
    title: 'Convert Video to MP3 Online - Audio Extractor',
    description: 'Extract audio from video files and download as MP3. 100% private in-browser conversion.',
    query: { tab: 'export', format: 'mp3' },
  },
  {
    slug: 'extract-audio-from-video',
    canonicalToolId: 'video-editor',
    title: 'Extract Audio from Video Online Free',
    description: 'Save video audio tracks as MP3, WAV, or M4A locally. No registration or uploads required.',
    query: { tab: 'export' },
  },
  {
    slug: 'coco-annotation-viewer',
    canonicalToolId: 'annotation-viewer',
    title: 'COCO Annotation Viewer & Dataset Builder',
    description: 'Draw, view, and edit COCO JSON dataset annotations on images in your browser.',
    query: { mode: 'coco' },
  },
  {
    slug: 'yolo-dataset-builder',
    canonicalToolId: 'annotation-viewer',
    title: 'YOLO Dataset Bounding Box Builder',
    description: 'Annotate images and export coordinates in YOLO TXT format for computer vision model training.',
    query: { mode: 'yolo' },
  },
  {
    slug: 'labelme-json-editor',
    canonicalToolId: 'annotation-viewer',
    title: 'LabelMe JSON Annotation Tool & Editor',
    description: 'Import, edit, and draw LabelMe JSON polygon/box shapes directly in your browser.',
    query: { mode: 'labelme' },
  },
  {
    slug: 'machine-learning-image-annotation-tool',
    canonicalToolId: 'annotation-viewer',
    title: 'Machine Learning Image Annotation Tool',
    description: 'Free online image annotation tool for machine learning datasets. Annotate bounding boxes and export to YOLO, COCO, or LabelMe formats.',
  },
  {
    slug: 'window-door-annotation-tool',
    canonicalToolId: 'annotation-viewer',
    title: 'Window & Door Annotation Tool for Computer Vision',
    description: 'Annotate windows, doors, and architectural components on images for machine learning object detection datasets.',
  },
  {
    slug: 'merge-pdf-free-no-watermark',
    canonicalToolId: 'pdf-merger',
    title: 'Merge PDF Free Online No Watermark',
    description: 'Combine multiple PDF documents into a single file in seconds. Secure client-side processing.',
  },
  {
    slug: 'compress-pdf-under-1mb',
    canonicalToolId: 'pdf-compressor',
    title: 'Compress PDF Under 1MB Online Free',
    description: 'Shrink PDF file size below 1MB or 2MB by optimizing images and DPI settings locally.',
    query: { dpi: '150' },
  },
  {
    slug: 'scanned-pdf-text-extractor',
    canonicalToolId: 'pdf-ocr-tool',
    title: 'Scanned PDF Text Extractor (OCR)',
    description: 'Convert scanned PDF pages and images to selectable, editable text. 100% private in-browser OCR.',
  },
  {
    slug: 'pdf-page-picker',
    canonicalToolId: 'pdf-page-extractor',
    title: 'PDF Page Picker - Extract Pages Online',
    description: 'Choose and extract specific pages or ranges from a PDF document to save as a new file.',
  },
  // ── Fuel Economy / Efficiency Converter ───────────────────────────────────
  // Google is already testing ToolVines for "fuel efficiency unit onuconvert" (28 impressions).
  // These aliases target the real search queries around that intent.
  {
    slug: 'fuel-efficiency-converter',
    canonicalToolId: 'fuel-economy-converter',
    title: 'Fuel Efficiency Converter Online Free | ToolVines',
    description: 'Convert fuel efficiency units instantly: MPG to L/100km, km/L to MPG, imperial MPG to metric. Free online fuel economy converter with unit comparison table.',
  },
  {
    slug: 'mpg-to-km-per-litre',
    canonicalToolId: 'fuel-economy-converter',
    title: 'MPG to km/L Converter Online Free',
    description: 'Convert miles per gallon (US or Imperial MPG) to kilometers per litre (km/L). Instant fuel efficiency conversion with formula explanation.',
    query: { from: 'mpg-us', to: 'km-per-litre' },
  },
  {
    slug: 'l-100km-to-mpg',
    canonicalToolId: 'fuel-economy-converter',
    title: 'L/100km to MPG Converter Online Free',
    description: 'Convert liters per 100 kilometers (L/100km) to miles per gallon (US MPG or Imperial MPG). Instant fuel economy conversion with vehicle examples.',
    query: { from: 'l-per-100km', to: 'mpg-us' },
  },
  {
    slug: 'mpg-to-l-100km',
    canonicalToolId: 'fuel-economy-converter',
    title: 'MPG to L/100km Converter Online Free',
    description: 'Convert miles per gallon to liters per 100 kilometers. Used by drivers switching between US and European fuel economy standards.',
    query: { from: 'mpg-us', to: 'l-per-100km' },
  },
  {
    slug: 'km-per-litre-to-mpg',
    canonicalToolId: 'fuel-economy-converter',
    title: 'km/L to MPG Converter Online Free',
    description: 'Convert kilometers per litre to miles per gallon (US or UK). Used across Asia and India for vehicle fuel economy comparison.',
    query: { from: 'km-per-litre', to: 'mpg-us' },
  },
  {
    slug: 'fuel-economy-unit-converter',
    canonicalToolId: 'fuel-economy-converter',
    title: 'Fuel Economy Unit Converter - MPG, L/100km, km/L',
    description: 'Convert between all major fuel economy units: US MPG, Imperial MPG, L/100km, and km/L. Free online fuel efficiency converter with formula table.',
  },
  // ── PDF Password Remover / Unlock PDF ─────────────────────────────────────
  // Google Search Console showed impressions for "pdf password remover" — a high-intent query.
  {
    slug: 'unlock-pdf',
    canonicalToolId: 'pdf-password-remover',
    title: 'Unlock PDF Online Free - Remove PDF Password',
    description: 'Remove password protection from PDF files online. Unlock user-password protected PDFs securely in your browser — no file uploads, 100% private.',
  },
  {
    slug: 'remove-pdf-password',
    canonicalToolId: 'pdf-password-remover',
    title: 'Remove PDF Password Online Free',
    description: 'Remove password from a PDF file without Adobe Acrobat. Free, private, and instant — works entirely in your browser with no server uploads.',
  },
  {
    slug: 'pdf-unlocker',
    canonicalToolId: 'pdf-password-remover',
    title: 'PDF Unlocker - Unlock Password Protected PDF Online',
    description: 'Unlock password-protected PDFs instantly. Enter the PDF password and download an unrestricted copy. Browser-only processing, zero file uploads.',
  },
  {
    slug: 'pdf-password-remover-free',
    canonicalToolId: 'pdf-password-remover',
    title: 'PDF Password Remover Free Online Without Adobe',
    description: 'Remove PDF password protection free online without Acrobat. Enter your password and unlock your PDF for printing, editing, and sharing.',
  },
  {
    slug: 'unlock-pdf-without-password',
    canonicalToolId: 'pdf-password-remover',
    title: 'Unlock PDF Without Password - Remove Restrictions Online',
    description: 'Remove owner-level PDF restrictions (printing, copying, editing) without a password. Free online PDF permission remover.',
  },
  // ── AI Tools Aliases ──────────────────────────────────────────────────────
  {
    slug: 'paragraph-rewriter',
    canonicalToolId: 'ai-paragraph-rewriter',
    title: 'AI Paragraph Rewriter Online Free',
    description: 'Rewrite paragraphs and sentences online. Choose between professional, formal, casual, or concise tones instantly.',
  },
  {
    slug: 'sop-generator',
    canonicalToolId: 'ai-sop-generator',
    title: 'AI SOP Generator - Standard Operating Procedure Creator',
    description: 'Create standard operating procedures (SOP) templates with AI. Outline business processes, roles, steps, and compliance rules.',
  },
  {
    slug: 'meta-description-generator',
    canonicalToolId: 'meta-description-generator',
    title: 'AI Meta Description Generator - SEO Meta Tag Writer',
    description: 'Generate SEO-optimized meta description tags conforming to length guidelines. Improve CTR for blog posts and websites.',
  },
  {
    slug: 'email-writer',
    canonicalToolId: 'ai-email-writer',
    title: 'AI Smart Email Writer - Draft Emails Online',
    description: 'Draft professional, formal, or casual emails with AI. Save time on customer outreach and business communications.',
  },
  // ── Marketing Calculators ──────────────────────────────────────────────────
  {
    slug: 'cpm-calculator',
    canonicalToolId: 'cpm-calculator',
    title: 'CPM Calculator - Marketing Cost Per Thousand Impressions',
    description: 'Calculate campaign CPM, total advertising cost, or impressions count. Estimate ad spend budgets for Facebook, Google, and YouTube ads.',
  },
  {
    slug: 'ctr-calculator',
    canonicalToolId: 'ctr-calculator',
    title: 'CTR Calculator - Click-Through Rate Online',
    description: 'Calculate Click-Through Rate (CTR) from clicks and impressions. Free, client-side calculator for SEO and ad campaign optimization.',
  },
  {
    slug: 'roas-calculator',
    canonicalToolId: 'roas-calculator',
    title: 'ROAS Calculator - Return on Ad Spend Online',
    description: 'Calculate Return on Ad Spend (ROAS) instantly. Track campaign revenues and ad expenses to measure ad performance.',
  },
  // ── Social Media Resizers ──────────────────────────────────────────────────
  {
    slug: 'instagram-image-resizer',
    canonicalToolId: 'instagram-resizer',
    title: 'Instagram Image Resizer - Crop & Resize Photos Online',
    description: 'Crop and resize images to standard Instagram dimensions for posts, stories, reels, and profile pictures with 1:1, 4:5, and 16:9 aspect ratios.',
  },
  {
    slug: 'instagram-post-resizer',
    canonicalToolId: 'instagram-resizer',
    title: 'Instagram Post Resizer - Resize Photo for IG Post online',
    description: 'Resize and crop photos for Instagram posts to fit square 1:1, portrait 4:5, or landscape 1.91:1 layouts instantly.',
  },
  {
    slug: 'instagram-story-resizer',
    canonicalToolId: 'instagram-resizer',
    title: 'Instagram Story Resizer - Crop Photo to 9:16',
    description: 'Crop and resize photos to the perfect Instagram Story dimensions (1080x1920 pixels). Fast, browser-based, and zero watermark.',
  },
  {
    slug: 'youtube-banner-resizer',
    canonicalToolId: 'social-media-resizer',
    title: 'YouTube Banner Resizer - Resize Channel Art 2560x1440 Online',
    description: 'Resize and crop channel banners to YouTube exact specifications (2560x1440 px TV / 1235x338 px Mobile safe zone). 100% free and client-side.',
  },
  {
    slug: 'youtube-thumbnail-resizer',
    canonicalToolId: 'social-media-resizer',
    title: 'YouTube Thumbnail Resizer - Resize Photo to 1280x720 HD',
    description: 'Resize and fit images to YouTube video thumbnail size (1280x720 pixels, 16:9 aspect ratio) with zero distortion or quality loss.',
  },
  {
    slug: 'facebook-cover-resizer',
    canonicalToolId: 'social-media-resizer',
    title: 'Facebook Cover & Post Resizer - Crop Photo for FB Online',
    description: 'Resize photos for Facebook cover photos, group banners, and shared posts (1200x630 & 820x312 pixels) instantly.',
  },
  {
    slug: 'tiktok-video-cover-resizer',
    canonicalToolId: 'social-media-resizer',
    title: 'TikTok Video Cover & Photo Resizer - 9:16 Vertical Crop',
    description: 'Resize and crop images for TikTok profile pictures, video covers, and vertical 9:16 posts with zero server upload.',
  },
  {
    slug: 'linkedin-banner-resizer',
    canonicalToolId: 'social-media-resizer',
    title: 'LinkedIn Banner & Header Resizer - 1584x396 Cover Photo',
    description: 'Crop and resize professional banner images for LinkedIn profiles and company pages (1584x396 & 1200x627 pixels).',
  },
  {
    slug: 'twitter-header-resizer',
    canonicalToolId: 'social-media-resizer',
    title: 'X / Twitter Banner Resizer - 1500x500 Header Photo Online',
    description: 'Resize images to fit X (Twitter) profile headers and post cards (1500x500 & 1600x900 pixels) perfectly.',
  },
  {
    slug: 'whatsapp-image-resizer',
    canonicalToolId: 'social-media-resizer',
    title: 'WhatsApp Image Resizer - Resize Photo for WhatsApp DP & Wallpaper',
    description: 'Resize photos for WhatsApp DP, profile picture, wallpaper, and status updates to match 500x500, 800x800, or 1080x1920 sizes.',
  },
];

function generateLandAliases(): ToolIntentAlias[] {
  const list: ToolIntentAlias[] = [];

  const conversionPairs: [string, string, string, string][] = [
    ['acre', 'square-feet', 'Acre', 'Square Feet'],
    ['acre', 'square-meter', 'Acre', 'Square Meter'],
    ['acre', 'square-yard', 'Acre', 'Square Yard'],
    ['acre', 'hectare', 'Acre', 'Hectare'],
    ['acre', 'cent', 'Acre', 'Cent'],
    ['acre', 'guntha', 'Acre', 'Guntha'],
    ['acre', 'bigha', 'Acre', 'Bigha'],
    ['acre', 'katha', 'Acre', 'Katha'],
    ['acre', 'kanal', 'Acre', 'Kanal'],
    
    ['hectare', 'acre', 'Hectare', 'Acre'],
    ['hectare', 'square-meter', 'Hectare', 'Square Meter'],
    ['hectare', 'square-feet', 'Hectare', 'Square Feet'],
    ['hectare', 'square-yard', 'Hectare', 'Square Yard'],
    
    ['square-meter', 'square-feet', 'Square Meter', 'Square Feet'],
    ['square-meter', 'square-yard', 'Square Meter', 'Square Yard'],
    ['square-meter', 'acre', 'Square Meter', 'Acre'],
    ['square-meter', 'hectare', 'Square Meter', 'Hectare'],
    
    ['square-feet', 'square-meter', 'Square Feet', 'Square Meter'],
    ['square-feet', 'square-yard', 'Square Feet', 'Square Yard'],
    ['square-feet', 'acre', 'Square Feet', 'Acre'],
    ['square-feet', 'hectare', 'Square Feet', 'Hectare'],
    
    ['square-yard', 'square-feet', 'Square Yard', 'Square Feet'],
    ['square-yard', 'square-meter', 'Square Yard', 'Square Meter'],
    ['square-yard', 'acre', 'Square Yard', 'Acre'],
    
    ['square-kilometer', 'acre', 'Square Kilometer', 'Acre'],
    ['square-kilometer', 'hectare', 'Square Kilometer', 'Hectare'],
    ['are', 'acre', 'Are', 'Acre'],
    ['are', 'square-meter', 'Are', 'Square Meter'],
    
    ['cent', 'acre', 'Cent', 'Acre'],
    ['cent', 'square-feet', 'Cent', 'Square Feet'],
    ['cent', 'square-meter', 'Cent', 'Square Meter'],

    ['bigha', 'square-feet', 'Bigha', 'Square Feet'],
    ['bigha', 'square-meter', 'Bigha', 'Square Meter'],
    ['bigha', 'acre', 'Bigha', 'Acre'],
    ['bigha', 'hectare', 'Bigha', 'Hectare'],
    ['bigha', 'katha', 'Bigha', 'Katha'],
    ['bigha', 'biswa', 'Bigha', 'Biswa'],
    ['biswa', 'bigha', 'Biswa', 'Bigha'],
    
    ['katha', 'square-feet', 'Katha', 'Square Feet'],
    ['katha', 'acre', 'Katha', 'Acre'],
    ['katha', 'bigha', 'Katha', 'Bigha'],
    ['katha', 'decimal', 'Katha', 'Decimal'],
    ['katha', 'square-meter', 'Katha', 'Square Meter'],
    
    ['gaj', 'square-feet', 'Gaj', 'Square Feet'],
    ['gaj', 'square-meter', 'Gaj', 'Square Meter'],
    ['gaj', 'acre', 'Gaj', 'Acre'],
    
    ['guntha', 'acre', 'Guntha', 'Acre'],
    ['guntha', 'square-feet', 'Guntha', 'Square Feet'],
    ['guntha', 'square-meter', 'Guntha', 'Square Meter'],
    
    ['ground', 'square-feet', 'Ground', 'Square Feet'],
    ['ground', 'acre', 'Ground', 'Acre'],
    ['ankanam', 'square-feet', 'Ankanam', 'Square Feet'],
    ['dhur', 'katha', 'Dhur', 'Katha'],
    ['dhur', 'square-feet', 'Dhur', 'Square Feet'],
    
    ['decimal', 'acre', 'Decimal', 'Acre'],
    ['decimal', 'katha', 'Decimal', 'Katha'],
    ['decimal', 'square-feet', 'Decimal', 'Square Feet'],

    ['kanal', 'acre', 'Kanal', 'Acre'],
    ['kanal', 'square-feet', 'Kanal', 'Square Feet'],
    ['kanal', 'marla', 'Kanal', 'Marla'],
    ['marla', 'kanal', 'Marla', 'Kanal'],
    ['marla', 'square-feet', 'Marla', 'Square Feet'],
    ['marla', 'acre', 'Marla', 'Acre'],

    ['ropani', 'square-feet', 'Ropani', 'Square Feet'],
    ['ropani', 'acre', 'Ropani', 'Acre'],
  ];

  for (const [fromS, toS, fromN, toN] of conversionPairs) {
    list.push({
      slug: `${fromS}-to-${toS}`,
      canonicalToolId: 'land-unit-converter',
      title: `${fromN} to ${toN} Converter`,
      description: `Convert ${fromN} to ${toN} instantly. Get accurate area conversion values for real estate, plot mapping, and agricultural land survey measurements online.`,
      query: { from: fromS, to: toS },
    });
  }

  const singleUnitConverters: [string, string][] = [
    ['bigha', 'Bigha'],
    ['katha', 'Katha'],
    ['marla', 'Marla'],
    ['kanal', 'Kanal'],
    ['gaj', 'Gaj'],
    ['guntha', 'Guntha'],
    ['decimal', 'Decimal'],
    ['kani', 'Kani'],
    ['shotangsho', 'Shotangsho'],
    ['gonda', 'Gonda'],
    ['ropani', 'Ropani'],
    ['aana', 'Aana'],
    ['paisa', 'Paisa'],
    ['dam', 'Dam'],
    ['donum', 'Donum'],
    ['dunam', 'Dunam'],
    ['feddan', 'Feddan'],
    ['jerib', 'Jerib'],
    ['biswansi', 'Biswansi'],
    ['ground', 'Ground'],
    ['ankanam', 'Ankanam'],
    ['dhur', 'Dhur'],
  ];

  for (const [slug, name] of singleUnitConverters) {
    list.push({
      slug: `${slug}-converter`,
      canonicalToolId: 'land-unit-converter',
      title: `${name} Converter & Area Calculator`,
      description: `Convert ${name} to other standard land units like Acre, Square Feet, Hectare, and Square Meter. Calculate area conversion values for real estate plots.`,
      query: { from: slug },
    });
  }

  const states = [
    { slug: 'up', name: 'UP (Uttar Pradesh)' },
    { slug: 'bihar', name: 'Bihar' },
    { slug: 'rajasthan', name: 'Rajasthan' },
    { slug: 'mp', name: 'MP (Madhya Pradesh)' },
    { slug: 'haryana', name: 'Haryana' },
    { slug: 'punjab', name: 'Punjab' },
    { slug: 'himachal', name: 'Himachal' },
    { slug: 'uttarakhand', name: 'Uttarakhand' },
    { slug: 'west-bengal', name: 'West Bengal' },
    { slug: 'assam', name: 'Assam' },
    { slug: 'jharkhand', name: 'Jharkhand' },
  ];

  for (const s of states) {
    list.push({
      slug: `${s.slug}-bigha-converter`,
      canonicalToolId: 'bigha-state-converter',
      title: `${s.name} Bigha Converter`,
      description: `Convert Bigha and Katha to Sq Ft, Acre, and Hectare online. Get accurate results using regional ${s.name} land unit conversion factors.`,
      query: { state: s.slug },
    });
  }

  list.push(
    {
      slug: 'katha-converter-bangladesh',
      canonicalToolId: 'land-unit-converter',
      title: 'Katha Converter Bangladesh',
      description: 'Convert Bangladesh Katha to Square Feet, Decimals, and standard metric area units.',
      query: { from: 'katha', region: 'bangladesh' },
    },
    {
      slug: 'decimal-converter-bangladesh',
      canonicalToolId: 'land-unit-converter',
      title: 'Decimal Converter Bangladesh (Satak)',
      description: 'Convert Bangladeshi Decimals / Shotangsho to Square Feet and standard units.',
      query: { from: 'decimal', region: 'bangladesh' },
    }
  );

  list.push({
    slug: 'kanal-marla-calculator',
    canonicalToolId: 'land-unit-converter',
    title: 'Kanal Marla Calculator',
    description: 'Calculate Kanal and Marla values to standard Square Feet, Square Yards, and Acres.',
    query: { from: 'kanal', to: 'marla' },
  });

  const shapes = [
    ['rectangle', 'Rectangle'],
    ['square', 'Square'],
    ['triangle', 'Triangle'],
    ['circle', 'Circle'],
    ['trapezoid', 'Trapezoid'],
    ['polygon', 'Polygon'],
    ['irregular-land', 'Irregular Land'],
    ['farm', 'Farm'],
    ['plot', 'Plot'],
    ['construction-site', 'Construction Site'],
  ];
  for (const [slug, name] of shapes) {
    list.push({
      slug: `${slug}-area-calculator`,
      canonicalToolId: 'land-area-calculator',
      title: `${name} Area Calculator`,
      description: `Calculate the total land, plot, or field area of a ${name.toLowerCase()} shape using boundary dimensions. Get instant area calculations in multiple units.`,
      query: { shape: slug },
    });
  }

  const propCalcs = [
    ['far', 'FAR'],
    ['fsi', 'FSI'],
    ['plot-coverage', 'Plot Coverage'],
    ['built-up-area', 'Built-up Area'],
    ['carpet-area', 'Carpet Area'],
    ['super-built-up-area', 'Super Built-up Area'],
    ['floor-area', 'Floor Area'],
    ['land-cost', 'Land Cost'],
    ['cost-per-sq-ft', 'Cost Per Sq Ft'],
    ['property-valuation', 'Property Valuation'],
    ['land-appreciation', 'Land Appreciation'],
  ];
  for (const [slug, name] of propCalcs) {
    list.push({
      slug: `${slug}-calculator`,
      canonicalToolId: 'property-construction-calculators',
      title: `${name} Calculator`,
      description: `Calculate property ${name.toLowerCase()} ratios, costs, coverage, and financial appreciation projections. Free real estate and construction planning calculator.`,
      query: { tool: slug },
    });
  }

  const surveyTools = [
    ['gps-coordinate-converter', 'GPS Coordinate Converter'],
    ['latitude-longitude-converter', 'Latitude Longitude Converter'],
    ['utm-converter', 'UTM Converter'],
    ['distance-between-coordinates', 'Distance Between Coordinates'],
    ['bearing-calculator', 'Bearing Calculator'],
    ['land-survey-calculator', 'Land Survey Calculator'],
    ['boundary-length-calculator', 'Boundary Length Calculator'],
    ['plot-mapping-calculator', 'Plot Mapping Calculator'],
  ];
  for (const [slug, name] of surveyTools) {
    list.push({
      slug: slug,
      canonicalToolId: 'survey-gis-tools',
      title: name,
      description: `Calculate geographic metrics, coordinate formats, bearing vectors, and geodesic distances. Free online tool for land survey and GIS mapping applications.`,
      query: { tool: slug },
    });
  }

  const govTools = [
    ['stamp-duty-calculator', 'Stamp Duty Calculator'],
    ['property-registration-calculator', 'Property Registration Calculator'],
    ['circle-rate-calculator', 'Circle Rate Calculator'],
    ['capital-gains-calculator', 'Capital Gains Calculator'],
    ['agricultural-land-tax-calculator', 'Agricultural Land Tax Calculator'],
    ['property-transfer-cost-calculator', 'Property Transfer Cost Calculator'],
  ];
  for (const [slug, name] of govTools) {
    list.push({
      slug: slug,
      canonicalToolId: 'government-revenue-tools',
      title: name,
      description: `Estimate government stamp duties, registration fees, capital gains indexation, and transfer taxes. Calculate property purchase costs and tax liabilities online.`,
      query: { tool: slug },
    });
  }

  const profTools = [
    ['plot-subdivision-calculator', 'Plot Subdivision'],
    ['road-setback-calculator', 'Road Setback'],
    ['building-coverage-calculator', 'Building Coverage'],
    ['excavation-volume-calculator', 'Excavation Volume'],
    ['earthwork-calculator', 'Earthwork'],
    ['fill-material-calculator', 'Fill Material'],
    ['concrete-volume-calculator', 'Concrete Volume'],
    ['fence-length-calculator', 'Fence Length'],
    ['boundary-wall-calculator', 'Boundary Wall'],
    ['land-levelling-calculator', 'Land Levelling'],
    ['site-development-calculator', 'Site Development'],
  ];
  for (const [slug, name] of profTools) {
    list.push({
      slug: slug,
      canonicalToolId: 'professional-construction-calculator',
      title: `${name} Calculator`,
      description: `Calculate professional ${name.toLowerCase()} volumes, spacing, layouts, and construction material metrics. Free engineering and builders calculator.`,
      query: { tool: slug },
    });
  }

  return list;
}

function generateFinanceAliases(): ToolIntentAlias[] {
  const list: ToolIntentAlias[] = [];

  // Emi & Loan Eligibility
  list.push(
    {
      slug: 'home-loan-emi-calculator',
      canonicalToolId: 'emi-calculator',
      title: 'Home Loan EMI Calculator',
      description: 'Calculate monthly home loan EMIs, interest breakdowns, and view your complete repayment schedule.',
      query: { type: 'home' },
    },
    {
      slug: 'car-loan-emi-calculator',
      canonicalToolId: 'emi-calculator',
      title: 'Car Loan EMI Calculator',
      description: 'Estimate monthly car loan payments, down payment adjustments, and total interest cost.',
      query: { type: 'car' },
    },
    {
      slug: 'personal-loan-emi-calculator',
      canonicalToolId: 'emi-calculator',
      title: 'Personal Loan EMI Calculator',
      description: 'Check personal loan monthly payments and principal/interest splits instantly.',
      query: { type: 'personal' },
    }
  );

  // SIP / SWP / FD / RD
  const investments = [
    ['sip-calculator', 'sip-calculator', 'SIP', 'mutual fund systematic investment plans'],
    ['mutual-fund-sip-calculator', 'sip-calculator', 'Mutual Fund SIP', 'SIP wealth growth'],
    ['lump-sum-calculator', 'sip-calculator', 'Lumpsum Investment', 'one-time investment returns'],
    ['swp-calculator', 'swp-calculator', 'SWP', 'systematic mutual fund withdrawals'],
    ['fd-calculator', 'fd-calculator', 'Fixed Deposit', 'FD interest maturity proceeds'],
    ['rd-calculator', 'rd-calculator', 'Recurring Deposit', 'monthly RD compound savings'],
  ];
  for (const [slug, id, title, desc] of investments) {
    list.push({
      slug,
      canonicalToolId: id,
      title: `${title} Calculator`,
      description: `Calculate estimated future returns for your ${desc} with compounding schedules.`,
      query: { tool: slug },
    });
  }

  // CAGR, Inflation, Compound Interest
  list.push(
    {
      slug: 'compound-interest-calculator',
      canonicalToolId: 'compound-interest-calculator',
      title: 'Compound Interest Calculator',
      description: 'Calculate compound interest on principal savings with monthly or yearly contribution additions.',
      query: { compounding: 'compound' },
    },
    {
      slug: 'simple-interest-calculator',
      canonicalToolId: 'compound-interest-calculator',
      title: 'Simple Interest Calculator',
      description: 'Calculate simple interest earnings on principal deposits without compounding additions.',
      query: { compounding: 'simple' },
    },
    {
      slug: 'cagr-calculator',
      canonicalToolId: 'cagr-calculator',
      title: 'CAGR Calculator',
      description: 'Calculate Compound Annual Growth Rate for multi-year stock or business investments.',
    },
    {
      slug: 'inflation-calculator',
      canonicalToolId: 'inflation-calculator',
      title: 'Inflation Calculator',
      description: 'Estimate purchasing power decay and future value targets based on average annual inflation rates.',
    }
  );

  // GST & Business calculators
  list.push(
    {
      slug: 'gst-calculator',
      canonicalToolId: 'gst-calculator',
      title: 'GST Calculator',
      description: 'Add or extract GST tax rates (5%, 12%, 18%, 28%) from gross/net product prices.',
      query: { country: 'in' },
    },
    {
      slug: 'vat-calculator',
      canonicalToolId: 'gst-calculator',
      title: 'VAT Calculator',
      description: 'Add or subtract Value Added Tax (VAT) brackets from item prices.',
      query: { country: 'global' },
    },
    {
      slug: 'salary-calculator',
      canonicalToolId: 'salary-calculator',
      title: 'Salary Calculator',
      description: 'Convert annual wage into monthly take-home, weekly payout, and hourly salary rates.',
    },
    {
      slug: 'income-tax-calculator',
      canonicalToolId: 'tax-calculator',
      title: 'Income Tax Calculator',
      description: 'Estimate progressive income tax liability, slab adjustments, and net taxable salary.',
    },
    {
      slug: 'margin-calculator',
      canonicalToolId: 'margin-calculator',
      title: 'Margin Calculator',
      description: 'Calculate gross profit margin percentage, markup percentage, cost base, and target revenue.',
    },
    {
      slug: 'profit-calculator',
      canonicalToolId: 'profit-calculator',
      title: 'Profit Calculator',
      description: 'Calculate gross profit, net profit, cost of goods, and return on investment (ROI).',
    }
  );

  // Add long-tail LPA salary intent URLs
  const lpaValues = [5, 6, 7, 8, 10, 12, 15, 20, 25, 30];
  for (const lpa of lpaValues) {
    list.push({
      slug: `${lpa}-lpa-in-hand-salary-calculator`,
      canonicalToolId: 'advanced-salary-calculator',
      title: `${lpa} LPA In-Hand Salary Calculator`,
      description: `Calculate the monthly in-hand take-home salary for a ${lpa} Lakhs per annum (LPA) CTC package under New and Old tax regimes.`,
      query: { ctc: (lpa * 100000).toString() },
    });
  }

  // Add monthly salary tax intent URLs
  const salaryTaxValues = [
    ['50000', '50,000'],
    ['75000', '75,000'],
    ['100000', '1 Lakh'],
    ['150000', '1.5 Lakh'],
    ['200000', '2 Lakh'],
  ];
  for (const [val, label] of salaryTaxValues) {
    list.push({
      slug: `${val}-salary-tax-calculator`,
      canonicalToolId: 'advanced-tax-calculator',
      title: `₹${label} Salary Tax Calculator`,
      description: `Calculate monthly tax deductions and take-home salary for a monthly salary of ₹${label}.`,
    });
  }

  return list;
}

function generateRequiredSeoAliases(): ToolIntentAlias[] {
  return [
    {
      slug: 'usd-to-inr',
      canonicalToolId: 'currency-converter',
      title: 'USD to INR Converter Online',
      description: 'Convert USD to INR instantly. Free online currency converter with live exchange rates.',
      query: { from: 'USD', to: 'INR' },
    },
    {
      slug: 'eur-to-inr',
      canonicalToolId: 'currency-converter',
      title: 'EUR to INR Converter Online',
      description: 'Convert EUR to INR instantly. Free online currency converter with live exchange rates.',
      query: { from: 'EUR', to: 'INR' },
    },
    {
      slug: 'wifi-qr-code-generator',
      canonicalToolId: 'qr-code-generator',
      title: 'WiFi QR Code Generator Online',
      description: 'Generate QR codes for WiFi networks. Connect to WiFi easily without typing passwords.',
      query: { type: 'wifi' },
    },
    {
      slug: 'vcard-qr-generator',
      canonicalToolId: 'qr-code-generator',
      title: 'vCard QR Code Generator Online',
      description: 'Create vCard QR codes to share contact details instantly.',
      query: { type: 'vcard' },
    },
    {
      slug: 'resize-image-for-instagram',
      canonicalToolId: 'image-resizer',
      title: 'Resize Image for Instagram Online',
      description: 'Resize images to Instagram standard post and story dimensions (e.g. 1080x1080, 1080x1350, 1080x1920) without losing quality.',
      query: { template: 'instagram' },
    },
    {
      slug: 'resize-image-for-whatsapp',
      canonicalToolId: 'image-resizer',
      title: 'Resize Image for WhatsApp Online',
      description: 'Resize photos for WhatsApp profile, chat wallpaper, and status dimensions (e.g. 500x500, 800x800).',
      query: { template: 'whatsapp' },
    },
    {
      slug: 'iss-tracker',
      canonicalToolId: 'satellite-tracker',
      title: 'Real-Time ISS Tracker & Orbit Position',
      description: 'Track the International Space Station (ISS) live, check coordinates, current speed, altitude, and upcoming passes over your location.',
      query: { mode: 'iss' },
    },
    {
      slug: 'starlink-tracker',
      canonicalToolId: 'satellite-tracker',
      title: 'Live Starlink Satellite Tracker & Orbit Path',
      description: 'Track Starlink satellite trains, launch groups, and orbital shells in real-time with full SGP4 local propagation.',
      query: { mode: 'starlink' },
    },
    {
      slug: 'satellite-pass-predictor',
      canonicalToolId: 'satellite-tracker',
      title: 'Satellite Pass Predictor & Overhead Visibility Calculator',
      description: 'Calculate rise time, max elevation angle, duration, and visual visibility of active earth satellites based on your current coordinates.',
      query: { tab: 'pass-prediction' },
    },
    {
      slug: 'orbit-visualizer',
      canonicalToolId: 'satellite-tracker',
      title: '3D Orbit Visualizer & Satellite Path Calculator',
      description: 'Visualize past, present, and future orbital ground tracks on interactive 2D maps and a 3D Earth Globe.',
      query: { tab: 'orbit-visualizer' },
    },
  ];
}

function generateCountryAliases(): ToolIntentAlias[] {
  const list: ToolIntentAlias[] = [];
  const countries = ['india', 'china', 'united-states', 'indonesia', 'brazil', 'russia', 'japan', 'germany', 'united-kingdom', 'france'];
  for (const c of countries) {
    const titleCase = c.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    list.push({
      slug: `${c}-country-statistics`,
      canonicalToolId: 'country-stats',
      title: `${titleCase} Statistics, GDP, Population & Life Expectancy`,
      description: `View ${titleCase} live population census, GDP growth rate, literacy rate, internet users, and carbon emissions. Comprehensive historical and current statistics.`,
      query: { country: titleCase }
    });
  }
  return list;
}

/**
 * Generates format-specific image compression intent pages.
 * e.g. compress-jpg-to-30kb, compress-jpeg-to-30kb, compress-png-to-50kb
 * Google already surfaces ToolVines for these queries — these pages convert impressions → clicks.
 */
function generateImageCompressionAliases(): ToolIntentAlias[] {
  const list: ToolIntentAlias[] = [];

  const sizes = [10, 20, 30, 50, 100, 150, 200, 300];
  const formats: { slug: string; label: string; format: 'jpeg' | 'png' | 'webp' }[] = [
    { slug: 'jpg', label: 'JPG', format: 'jpeg' },
    { slug: 'jpeg', label: 'JPEG', format: 'jpeg' },
    { slug: 'png', label: 'PNG', format: 'png' },
  ];

  for (const { slug: fSlug, label: fLabel, format } of formats) {
    for (const kb of sizes) {
      const sizeLabel = `${kb}KB`;
      list.push({
        slug: `compress-${fSlug}-to-${kb}kb`,
        canonicalToolId: 'image-compressor',
        title: `Compress ${fLabel} to ${sizeLabel} Online Free | ToolVines`,
        description: `Reduce ${fLabel} file size to under ${sizeLabel} without losing quality. Free online ${fLabel} compressor — no upload, 100% private, instant download.`,
        query: { maxKb: String(kb), format },
      });
    }
  }

  return list;
}

/**
 * Generates use-case-specific image compression intent pages.
 * Targets high-intent searches like "passport photo to 30kb", "signature to 30kb", etc.
 * These dominate government exam and application form search queries.
 */
function generateUseCaseCompressionAliases(): ToolIntentAlias[] {
  return [
    // ── Passport photo size targets ────────────────────────────────────────────
    {
      slug: 'passport-photo-to-20kb',
      canonicalToolId: 'image-compressor',
      title: 'Compress Passport Photo to 20KB Online Free',
      description: 'Reduce passport photo size to under 20KB for government portals and exam applications. Free, private, instant — no upload required.',
      query: { maxKb: '20', format: 'jpeg' },
    },
    {
      slug: 'passport-photo-to-30kb',
      canonicalToolId: 'image-compressor',
      title: 'Compress Passport Photo to 30KB Online Free',
      description: 'Compress your passport photo to under 30KB for SSC, UPSC, state board, or visa applications. Works entirely in your browser.',
      query: { maxKb: '30', format: 'jpeg' },
    },
    {
      slug: 'passport-photo-to-50kb',
      canonicalToolId: 'image-compressor',
      title: 'Compress Passport Photo to 50KB Online Free',
      description: 'Resize and compress your passport photo to meet the 50KB file size limit required by many online portals and college admission forms.',
      query: { maxKb: '50', format: 'jpeg' },
    },
    {
      slug: 'passport-photo-to-100kb',
      canonicalToolId: 'image-compressor',
      title: 'Compress Passport Photo to 100KB Online Free',
      description: 'Reduce passport photo size to under 100KB for university, visa, or job application portals. 100% browser-based, no file upload.',
      query: { maxKb: '100', format: 'jpeg' },
    },
    // ── Signature size targets ─────────────────────────────────────────────────
    {
      slug: 'signature-to-20kb',
      canonicalToolId: 'image-compressor',
      title: 'Compress Signature to 20KB Online Free',
      description: 'Compress your digital signature image to under 20KB for SSC CGL, CHSL, RRB, and other government exam forms.',
      query: { maxKb: '20', format: 'jpeg' },
    },
    {
      slug: 'signature-to-30kb',
      canonicalToolId: 'image-compressor',
      title: 'Compress Signature to 30KB Online Free',
      description: 'Reduce signature image size to under 30KB for government portals, exam registrations, and bank account applications.',
      query: { maxKb: '30', format: 'jpeg' },
    },
    {
      slug: 'signature-to-50kb',
      canonicalToolId: 'image-compressor',
      title: 'Compress Signature to 50KB Online Free',
      description: 'Compress your signature image to fit the 50KB upload limit — no software needed, works instantly in any browser.',
      query: { maxKb: '50', format: 'jpeg' },
    },
    // ── Generic photo / image intent targets ──────────────────────────────────
    {
      slug: 'photo-to-30kb',
      canonicalToolId: 'image-compressor',
      title: 'Photo to 30KB Converter Online Free',
      description: 'Instantly convert any photo to under 30KB. Perfect for government forms, college admissions, and job applications that require small images.',
      query: { maxKb: '30', format: 'jpeg' },
    },
    {
      slug: 'photo-to-50kb',
      canonicalToolId: 'image-compressor',
      title: 'Photo to 50KB Converter Online Free',
      description: 'Convert any photo to under 50KB online. Works on mobile and desktop — private, fast, and free with no account required.',
      query: { maxKb: '50', format: 'jpeg' },
    },
    {
      slug: 'image-to-30kb',
      canonicalToolId: 'image-compressor',
      title: 'Image to 30KB Online Converter Free',
      description: 'Compress any image to under 30KB — the most common limit for government exam portals, visa applications, and admission forms.',
      query: { maxKb: '30', format: 'jpeg' },
    },
    {
      slug: 'image-to-50kb',
      canonicalToolId: 'image-compressor',
      title: 'Image to 50KB Online Converter Free',
      description: 'Reduce image size to under 50KB online with ToolVines. No registration, no server uploads — completely private browser processing.',
      query: { maxKb: '50', format: 'jpeg' },
    },
    {
      slug: 'image-to-100kb',
      canonicalToolId: 'image-compressor',
      title: 'Image to 100KB Online Converter Free',
      description: 'Compress images to under 100KB online without losing quality. Download instantly — no file size limits, no watermarks.',
      query: { maxKb: '100', format: 'jpeg' },
    },
    {
      slug: 'image-size-reducer-30kb',
      canonicalToolId: 'image-compressor',
      title: 'Image Size Reducer to 30KB Online Free',
      description: 'Use ToolVines Image Size Reducer to shrink any photo to 30KB or less. Ideal for SSC, UPSC, and other Indian government exam photo requirements.',
      query: { maxKb: '30', format: 'jpeg' },
    },
    {
      slug: 'resize-image-to-30kb',
      canonicalToolId: 'image-compressor',
      title: 'Resize Image to 30KB Online Free Without Quality Loss',
      description: 'Resize and compress any image to under 30KB without visible quality degradation. Perfect for passport photos and online form uploads.',
      query: { maxKb: '30', format: 'jpeg' },
    },
    {
      slug: 'resize-image-to-50kb',
      canonicalToolId: 'image-compressor',
      title: 'Resize Image to 50KB Online Free Without Quality Loss',
      description: 'Reduce image file size to 50KB or less while preserving clarity. Use for government applications, job portals, and college admissions.',
      query: { maxKb: '50', format: 'jpeg' },
    },
    // ── Photo compressor intent ────────────────────────────────────────────────
    {
      slug: 'compress-photo-to-30kb',
      canonicalToolId: 'image-compressor',
      title: 'Compress Photo to 30KB Online Without Quality Loss',
      description: 'Compress any photo to under 30KB instantly. Supports JPG, JPEG, PNG, and WebP. No account, no upload — 100% private in-browser compression.',
      query: { maxKb: '30', format: 'jpeg' },
    },
    {
      slug: 'compress-photo-to-50kb',
      canonicalToolId: 'image-compressor',
      title: 'Compress Photo to 50KB Online Without Quality Loss',
      description: 'Shrink photos to under 50KB for government exam portals, visa forms, and job applications. Free and private — nothing leaves your browser.',
      query: { maxKb: '50', format: 'jpeg' },
    },
    {
      slug: 'compress-photo-to-100kb',
      canonicalToolId: 'image-compressor',
      title: 'Compress Photo to 100KB Online Free',
      description: 'Easily compress any photo to under 100KB. Works on mobile, tablet, and desktop. Instant download, no watermark, no server uploads.',
      query: { maxKb: '100', format: 'jpeg' },
    },
    {
      slug: 'compress-photo-to-200kb',
      canonicalToolId: 'image-compressor',
      title: 'Compress Photo to 200KB Online Free',
      description: 'Reduce photo file size to under 200KB. Ideal for email attachments, web uploads, and document portals that require smaller images.',
      query: { maxKb: '200', format: 'jpeg' },
    },
    // ── Aadhaar / Government ID photo targets ─────────────────────────────────
    {
      slug: 'compress-aadhaar-photo-to-30kb',
      canonicalToolId: 'image-compressor',
      title: 'Compress Aadhaar Photo to 30KB Online Free',
      description: 'Compress your Aadhaar card photo to under 30KB for UIDAI and other government portal uploads. Safe, fast, and private.',
      query: { maxKb: '30', format: 'jpeg' },
    },
    {
      slug: 'compress-aadhaar-photo-to-20kb',
      canonicalToolId: 'image-compressor',
      title: 'Compress Aadhaar Photo to 20KB Online Free',
      description: 'Reduce Aadhaar card image size to under 20KB for online application portals. No registration needed — works entirely in your browser.',
      query: { maxKb: '20', format: 'jpeg' },
    },
    // ── Phase 3 SEO Intent Aliases ──────────────────────────────────────────
    {
      slug: 'extract-text-from-image',
      canonicalToolId: 'image-to-text',
      title: 'Extract Text from Image Online Free',
      description: 'Convert photos, screenshots, and document scans into copyable text using browser-based OCR technology.',
    },
    {
      slug: 'photo-to-text-converter',
      canonicalToolId: 'image-to-text',
      title: 'Photo to Text Converter Online',
      description: 'Turn any picture of text into editable text instantly. 100% private client-side OCR with no server uploads.',
    },
    {
      slug: 'ocr-online-free',
      canonicalToolId: 'image-to-text',
      title: 'Free Online OCR Tool - Optical Character Recognition',
      description: 'Free browser-based OCR tool to recognize text in images. Supports 13 languages, copy to clipboard, and .txt download.',
    },
    {
      slug: 'convert-svg-to-png',
      canonicalToolId: 'svg-to-png',
      title: 'Convert SVG to PNG Online Free',
      description: 'Export SVG vector files as PNG images at 1x, 2x, 4x, 8x or custom pixel dimensions. Transparent background supported.',
    },
    {
      slug: 'export-svg-as-png',
      canonicalToolId: 'svg-to-png',
      title: 'Export SVG as PNG High Resolution',
      description: 'Render SVG vectors into crisp, high-resolution PNG raster graphics directly in your browser without software.',
    },
    {
      slug: 'compress-multiple-images-online',
      canonicalToolId: 'batch-image-compressor',
      title: 'Compress Multiple Images Online Free',
      description: 'Batch compress dozens of JPG, PNG, and WebP images simultaneously. Preview file savings and download all as a ZIP file.',
    },
    {
      slug: 'bulk-jpg-compressor',
      canonicalToolId: 'batch-image-compressor',
      title: 'Bulk JPG Compressor - Download as ZIP',
      description: 'Reduce the file size of multiple JPG photos at once. Set custom quality and export all compressed files in a single archive.',
    },
    {
      slug: 'ai-image-upscaler-free',
      canonicalToolId: 'image-upscaler',
      title: 'AI Image Upscaler Online Free (2x & 4x)',
      description: 'Upscale and enhance image resolution by 2x or 4x using browser-side Lanczos resampling. Side-by-side comparison view.',
    },
    {
      slug: 'increase-image-resolution',
      canonicalToolId: 'image-upscaler',
      title: 'Increase Image Resolution Online without Quality Loss',
      description: 'Enlarge small photos and thumbnails with high-quality interpolation. Fast, private, and 100% browser-based.',
    },
  ];
}

export const toolIntentAliases: ToolIntentAlias[] = [
  ...staticAliases,
  ...generateLandAliases(),
  ...generateFinanceAliases(),
  ...generateRequiredSeoAliases(),
  ...generateCountryAliases(),
  ...generateImageCompressionAliases(),
  ...generateUseCaseCompressionAliases(),
];

const aliasMap = new Map(toolIntentAliases.map((alias) => [alias.slug, alias]));

export const toolIntentAliasSlugs = toolIntentAliases.map((alias) => alias.slug);

export function getToolIntentAlias(slug: string) {
  return aliasMap.get(slug.toLowerCase()) ?? null;
}
