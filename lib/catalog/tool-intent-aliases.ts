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

export const toolIntentAliases: ToolIntentAlias[] = [
  ...staticAliases,
  ...generateLandAliases(),
  ...generateFinanceAliases(),
  ...generateRequiredSeoAliases(),
  ...generateCountryAliases(),
];

const aliasMap = new Map(toolIntentAliases.map((alias) => [alias.slug, alias]));

export const toolIntentAliasSlugs = toolIntentAliases.map((alias) => alias.slug);

export function getToolIntentAlias(slug: string) {
  return aliasMap.get(slug.toLowerCase()) ?? null;
}
