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
  'video-tools': {
    intro: 'Edit, cut, trim, and reframe videos directly in your browser. Add subtitles, record voiceovers, and auto-generate shorts.',
    seoDescription: 'Explore free online video tools. Slice and reframe clips, apply custom styled overlays, record screen and audio, and download watermark-free outputs.',
    faq: [
      {
        question: 'Does the video editor support watermark-free downloads?',
        answer: 'Yes. ToolVines Studio Video Editor processes all projects directly in your browser without adding any watermarks.',
      },
      {
        question: 'Can I generate vertical formats for TikTok or YouTube Shorts?',
        answer: 'Yes. You can switch aspects (16:9, 9:16, 1:1) and use the AI Shorts scanner to extract crop boundaries instantly.',
      },
    ],
    relatedCategoryIds: ['image-tools', 'design-studio'],
    featuredToolIds: ['video-editor'],
  },
  'annotation-tools': {
    intro: 'Draw, edit, and export image annotations for machine learning datasets—including window, door, facade, and architectural annotation targets.',
    seoDescription: 'Explore free online image annotation tools. Generate bounding boxes and polygons for machine learning datasets and computer vision models completely locally in your browser.',
    faq: [
      {
        question: 'What annotation shapes are supported?',
        answer: 'Our universal annotation tool supports rectangles, circles, triangles, polygons, lines, points, and custom paths.',
      },
      {
        question: 'Can I import existing datasets?',
        answer: 'Yes. You can import existing annotations in COCO JSON, LabelMe JSON, or YOLO text formats to visualize and edit them.',
      },
      {
        question: 'Are my annotation datasets uploaded to any server?',
        answer: 'No. The universal annotation tool runs entirely client-side. Your images and bounding box/polygon files never leave your computer.',
      },
      {
        question: 'Which machine learning export formats are supported?',
        answer: 'You can export your dataset overlays in COCO JSON, LabelMe JSON, YOLO text, Pascal VOC XML, and CSV formats.',
      },
    ],
    relatedCategoryIds: ['image-tools', 'developer-tools', 'utilities'],
    featuredToolIds: ['annotation-viewer'],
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
  'design-studio': {
    intro: 'Unlock premium, watermark-free document design. Craft professional resumes and beautiful marriage biodatas directly on our interactive digital canvas.',
    seoDescription: 'Create beautiful, print-ready documents online. Use our design studio tools to format marriage biodatas, professional resumes, and CVs with zero watermarks.',
    faq: [
      {
        question: 'Are the templates editable?',
        answer: 'Yes. All templates inside the Design Studio are fully customizable, letting you modify text, reorder sections, and adjust layouts directly on the canvas.',
      },
      {
        question: 'Can I download the output as PDF?',
        answer: 'Yes, you can export your customized layouts as high-quality PDFs with zero watermark and no account required.',
      },
    ],
    relatedCategoryIds: ['document-tools', 'utilities'],
    featuredToolIds: ['resume-builder', 'biodata-maker'],
  },
  'ai-tools': {
    intro: 'AI-assisted writing and productivity workflows powered by OpenAI integrations.',
    seoDescription: 'Discover production-ready AI tools for text summarization, rewriting, git commits, SQL queries, and code documentation.',
    faq: [
      {
        question: 'Do AI tools run securely?',
        answer: 'Yes. You can supply your own OpenAI API key which is stored strictly on your local browser. All connection requests are encrypted and never shared.',
      },
      {
        question: 'Do these tools support custom tone settings?',
        answer: 'Yes. Workflows like the Paragraph Rewriter and Text Summarizer include preset options for output tone (e.g. concise, professional, friendly) and length.',
      },
    ],
    relatedCategoryIds: ['document-tools', 'developer-tools'],
    featuredToolIds: ['ai-text-summarizer', 'ai-paragraph-rewriter', 'commit-message-generator'],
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
    intro: 'General-purpose utilities for quick conversion and everyday helper workflows.',
    seoDescription: 'Browse utility tools for practical conversions and lightweight helper workflows.',
    faq: [
      {
        question: 'Are utility tools browser-based?',
        answer: 'Yes. Utilities are designed for direct browser usage and fast iteration.',
      },
      {
        question: 'Can utility tools be used on mobile devices?',
        answer: 'Yes. Utility tools are responsive and optimized for both desktop and mobile usage.',
      },
    ],
    relatedCategoryIds: ['image-tools', 'calculators'],
    featuredToolIds: ['temperature-converter'],
  },
  'developer-tools': {
    intro: 'Developer-first utilities for JSON editing, validation, conversion, dataset annotation workflows, and production debugging.',
    seoDescription: 'Use developer tools for JSON formatting, schema generation, type conversion, annotation dataset validation, and practical API debugging workflows.',
    faq: [
      {
        question: 'Are developer tools suitable for API debugging?',
        answer: 'Yes. Developer tools are designed for common API and payload workflows such as JSON formatting and URL encoding.',
      },
      {
        question: 'Do developer tools run locally in-browser?',
        answer: 'Yes. Most developer workflows run in-browser with immediate output and no account required.',
      },
    ],
    relatedCategoryIds: ['utilities', 'document-tools'],
    featuredToolIds: ['json-formatter', 'json-validator', 'json-schema-generator', 'coco-validator', 'url-encoder'],
  },
  'land-measurement-tools': {
    intro: 'Accurately convert regional land measurements, calculate built-up space limits, and estimate construction materials.',
    seoDescription: 'Explore land and property tools to convert between Acre, Bigha, Hectare, Katha, Marla, and Kanal, calculate Floor Space Index (FSI/FAR), and estimate development cost.',
    faq: [
      {
        question: 'Does the land unit converter support regional Indian units like Bigha and Katha?',
        answer: 'Yes. The converter dynamically adapts conversion factors for Bigha, Katha, and Biswa based on local state definitions (e.g. UP, Bihar, Punjab, West Bengal).',
      },
      {
        question: 'What is FAR and FSI compliance?',
        answer: 'Floor Area Ratio (FAR) and Floor Space Index (FSI) define the maximum built-up area allowed on a plot based on local municipal bylaws. The calculator maps these limits using plot sizes.',
      },
      {
        question: 'How does the Irregular Land Calculator work?',
        answer: 'It uses Heron\'s triangulation formula to split irregular 4-sided plots into two triangles, computing exact area dimensions from boundary lengths and diagonals.',
      },
    ],
    relatedCategoryIds: ['calculators', 'utilities'],
    featuredToolIds: ['land-unit-converter', 'land-area-calculator', 'property-construction-calculators'],
  },
  'finance-calculators': {
    intro: 'Calculate loan EMIs, plan long-term compound wealth growth, and compute tax distributions.',
    seoDescription: 'Explore finance calculators to estimate EMI repayments, calculate mutual fund SIP growth, compare RD/FD returns, and determine GST or tax liabilities.',
    faq: [
      {
        question: 'Are my financial calculations saved or shared?',
        answer: 'No. All calculations are executed completely inside your web browser. None of your income, loan amounts, or savings figures are sent to any server.',
      },
      {
        question: 'What is the difference between simple and compound interest?',
        answer: 'Simple interest calculates returns only on the original principal amount. Compound interest calculates returns on the principal plus any accumulated interest from previous periods, allowing wealth to grow exponentially over time.',
      },
      {
        question: 'How does an EMI calculator help?',
        answer: 'An EMI calculator shows your monthly loan repayment amounts, giving a clear overview of how much interest you will pay over the loan tenure to help budget borrowing costs.',
      },
    ],
    relatedCategoryIds: ['calculators', 'utilities'],
    featuredToolIds: ['emi-calculator', 'sip-calculator', 'gst-calculator'],
  },
  'space-astronomy-tools': {
    intro: 'Track orbital spacecraft, monitor active constellations, and predict viewing conditions from your location.',
    seoDescription: 'Use space and astronomy tools to track the ISS, Starlink trains, weather satellites, and GPS satellites. Compute precise orbits and viewing schedules locally in your browser.',
    faq: [
      {
        question: 'How does local satellite tracking work?',
        answer: 'ToolVines uses standard SGP4 orbital propagation algorithms calculated directly in your browser. By loading Two-Line Element (TLE) datasets, the satellite\'s current position, speed, and altitude are computed in real-time without relying on external location API servers.',
      },
      {
        question: 'Where does the satellite orbit data come from?',
        answer: 'The orbital elements are fetched from CelesTrak, the premier authority on orbital data. We store the TLE elements locally in your browser and automatically update them every 12 hours.',
      },
      {
        question: 'How do I predict when a satellite will pass overhead?',
        answer: 'By entering or sharing your local coordinates, our pass predictor calculates the elevation angle and relative path of the satellite. It displays the rise time, peak visibility duration, and set time for upcoming orbits.',
      },
    ],
    relatedCategoryIds: ['utilities', 'developer-tools'],
    featuredToolIds: ['satellite-tracker'],
  },
  explainers: {
    intro: 'Interactive visual explainers demonstrating how core technology systems work under the hood.',
    seoDescription: 'Explore step-by-step visual explainers for HTTP/HTTPS, GPS satellite triangulation, UPI bank routing, cloud computing networks, and banking currency creation.',
    faq: [
      {
        question: 'How do these visual explainers help?',
        answer: 'They break down complex technology frameworks into animated, interactive steps so you can visually trace data packets, network routes, and logical sequences in real time.',
      },
      {
        question: 'Do these simulators run locally?',
        answer: 'Yes. All animated graphs, 3D globes, and interactive diagrams run entirely in your browser using modern vector and WebGL graphics.',
      },
    ],
    relatedCategoryIds: ['utilities', 'developer-tools'],
    featuredToolIds: ['how-internet-works', 'how-https-works', 'how-gps-works'],
  },
  'earth-simulation-tools': {
    intro: 'Interactive scientific simulation tools mapping planetary climate changes, global populations, and hypothetical cosmic scenarios.',
    seoDescription: 'Analyze sea level rise flooding impacts, follow global population tickers, trace international routing hops, and explore hypothetical Earth change events.',
    faq: [
      {
        question: 'Are the climate and flood models realistic?',
        answer: 'The simulations use simplified scientific algorithms (such as elevation threshold flooding) for educational demonstrations and visualization purposes.',
      },
      {
        question: 'Can I test hypothetical "what-if" scenarios?',
        answer: 'Yes. The simulators feature adjustable variables like slowdown duration, gravity constants, and asteroid diameters to visualize potential global consequences.',
      },
    ],
    relatedCategoryIds: ['space-astronomy-tools', 'utilities'],
    featuredToolIds: ['flood-simulator', 'internet-route-simulator', 'world-population-simulator'],
  },

};

export function getCategorySeoContent(categoryId: string) {
  return categorySeoContent[categoryId] ?? null;
}
