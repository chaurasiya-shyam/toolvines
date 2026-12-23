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
        answer: 'Yes. PDF tools open and change your file inside your browser, so the file is not uploaded. The one exception is the optional AI clean-up of extracted text, which sends that text to our server when you switch it on.',
      },
      {
        question: 'Is it safe to unlock password-protected PDFs here?',
        answer: 'The password removal runs entirely in your browser, so neither the PDF nor its password is uploaded. You need to know the password, and you should only unlock files you are allowed to change.',
      },
      {
        question: 'Can I compress a PDF to a specific size like 1MB?',
        answer: 'You choose a compression level and see the new size before downloading. Scanned and photo-heavy PDFs shrink the most; a PDF that is mostly text may barely change.',
      },
      {
        question: 'How do I split a large PDF into separate pages?',
        answer: 'You can use the PDF Splitter tool to extract all pages into separate files, or select specific page ranges to download as a new PDF document.',
      },
      {
        question: 'Can I convert images to PDF format?',
        answer: 'Yes. The Image to PDF converter supports dragging and dropping multiple JPG, PNG, or WebP images and compiling them into a single PDF document in seconds.',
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
        answer: 'Yes. Enter a target such as 20 KB, 50 KB or 100 KB in the image compressor and it lowers the quality, then the dimensions, until the photo fits.',
      },
      {
        question: 'What is the difference between image compressing and image resizing?',
        answer: 'Compressing reduces the image file size (in KB/MB) by optimizing pixel details, while resizing changes the actual width and height dimensions of the photo.',
      },
      {
        question: 'Can I resize images for specific social media dimensions?',
        answer: 'Yes. Use the Social Media Resizer or Instagram Resizer to choose pre-configured templates for Instagram posts, stories, YouTube thumbnails, Facebook covers, and LinkedIn banners.',
      },
      {
        question: 'Will compressing my photo reduce its visual quality?',
        answer: 'A little, because JPG and WebP compression discards detail. At moderate settings the difference is hard to see. Very small targets such as 20 KB will look softer.',
      },
      {
        question: 'Can I compress signature and passport photos for government portals?',
        answer: 'Yes. There are presets for common exam forms such as SSC and UPSC. Portals change their limits, so check the current notice before you upload.',
      },
    ],
    relatedCategoryIds: ['utilities', 'document-tools'],
    featuredToolIds: ['image-resizer', 'image-compressor'],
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
  'ai-tools': {
    intro: 'Write emails, summaries, SQL, formulas and documentation with AI. Describe what you need, check the draft, then ask for changes.',
    seoDescription: 'Free AI tools to summarize text, write emails, cover letters and job descriptions, and create SQL queries, Excel formulas and commit messages. No account needed.',
    faq: [
      {
        question: 'What happens to the text I enter?',
        answer: 'It is sent over an encrypted connection to our server, which passes it to an AI model on Amazon Web Services to write the answer. Do not paste passwords, keys or confidential records.',
      },
      {
        question: 'Are the AI tools free?',
        answer: 'Every visitor gets 20 credits a day without an account. Most answers use one credit, and a few larger ones use two. The count resets at midnight UTC.',
      },
      {
        question: 'Can I trust the answers?',
        answer: 'Treat them as a first draft. AI can get facts, formulas and code wrong, so check names, numbers and dates, and test any command or query on a copy before you use it for real.',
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
      {
        question: 'Are health calculators accurate for medical diagnosis?',
        answer: 'No. Health tools like the BMI, BMR, or Body Fat calculators provide helpful estimates based on standard formulas, but should not replace professional medical advice.',
      },
      {
        question: 'Can I calculate date differences and age in calendar days?',
        answer: 'Yes. The Age Calculator calculates your exact age in years, months, and days, and also shows the total hours, minutes, and seconds since your birth.',
      },
      {
        question: 'How is student grade percentage calculated?',
        answer: 'Enter your marks and the maximum for each subject. The calculator adds them up and shows the total, the percentage and the grade.',
      },
      {
        question: 'Does the calorie calculator recommend a daily meal plan?',
        answer: 'The calorie calculator estimates your daily energy needs (TDEE) based on your height, weight, age, and activity level. It helps you determine targets for weight loss or gain but does not create meal sheets.',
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
        answer: 'Most run entirely in your browser. Tools that need live data, such as exchange rates, fetch it from a server and say so on their page.',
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
        answer: 'Most do, including the JSON, encoding, regex and hashing tools. Tools that have to contact another server, such as the API client or DNS lookup, say so on their page.',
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
      {
        question: 'How do I convert Kanal to Marla land area?',
        answer: 'Multiply by 20: 1 Kanal is 20 Marla. The size of a Marla itself differs by region, commonly 272.25 or 225 square feet, so pick the one used in your land record.',
      },
      {
        question: 'What is a Hectare compared to an Acre?',
        answer: 'A Hectare is a metric land unit representing 10,000 square meters. An Acre is an imperial unit (43,560 square feet). 1 Hectare is equivalent to approximately 2.47 Acres.',
      },
      {
        question: 'Can I calculate the volume of concrete needed for a construction slab?',
        answer: 'Yes. The Concrete Calculator computes the exact cubic feet or cubic yards of concrete mix required based on the slab length, width, and thickness.',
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
      {
        question: 'What is a Mutual Fund SIP?',
        answer: 'A Systematic Investment Plan (SIP) allows you to invest a fixed amount of money regularly (e.g. monthly) into mutual funds, taking advantage of rupee cost averaging and compound interest.',
      },
      {
        question: 'How do I calculate GST online?',
        answer: 'You can use the GST Calculator to either add or subtract a tax slab (5%, 18% or 40%, or an older 12% or 28% rate) from any base amount. It shows CGST and SGST splits automatically.',
      },
      {
        question: 'Can I forecast startup burn rate and runway?',
        answer: 'Yes. The Startup Burn Rate Calculator compares your starting and ending cash buffers across a time period to output your monthly spend rates and remaining business runway.',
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
        answer: 'Yes. The diagrams and animations run in your browser. No information you enter is needed or sent.',
      },
    ],
    relatedCategoryIds: ['utilities', 'developer-tools'],
    featuredToolIds: ['how-internet-works', 'how-https-works', 'how-gps-works'],
  },
  'earth-simulation-tools': {
    intro: 'Interactive scientific simulation tools for day and night, world population, country facts and “what if” questions about Earth.',
    seoDescription: 'See day and night move across the globe, watch world population estimates, compare countries and explore what-if questions about Earth.',
    faq: [
      {
        question: 'How accurate are the simulators?',
        answer: 'Day and night positions are calculated from real solar geometry and country figures come from the World Bank. The what-if scenarios are simplified models made for learning.',
      },
      {
        question: 'Can I test hypothetical "what-if" scenarios?',
        answer: 'Yes. The simulators feature adjustable variables like slowdown duration, gravity constants, and asteroid diameters to visualize potential global consequences.',
      },
    ],
    relatedCategoryIds: ['space-astronomy-tools', 'utilities'],
    featuredToolIds: ['world-population-simulator', 'earth-day-night-simulator', 'country-stats'],
  },
  'marketing-tools': {
    intro: 'Calculate advertising budgets, click-through rates, CPM costs, and investment ROI directly in your browser.',
    seoDescription: 'Explore marketing tools to calculate CPM rates, campaign CTRs, influencer payouts, and project returns instantly.',
    faq: [
      {
        question: 'What is CPM in advertising?',
        answer: 'CPM stands for Cost Per Mille (thousand). It measures the cost of showing an ad to 1,000 people.'
      },
      {
        question: 'Are my marketing numbers shared?',
        answer: 'No. All calculations are executed completely inside your browser using client-side JavaScript. None of your ad budgets or campaigns are uploaded.'
      }
    ],
    relatedCategoryIds: ['calculators', 'finance-calculators'],
    featuredToolIds: ['cpm-calculator', 'ctr-calculator']
  },
  'social-media-tools': {
    intro: 'Resize, crop, and optimize photos to match strict dimensions for Instagram, WhatsApp, and other platforms.',
    seoDescription: 'Crop and resize images to standard aspect ratios for Instagram posts, stories, WhatsApp status updates, and profile pictures.',
    faq: [
      {
        question: 'What is the correct aspect ratio for Instagram Stories?',
        answer: 'The standard aspect ratio is 9:16, which corresponds to 1080x1920 pixels.'
      },
      {
        question: 'Can I resize images for WhatsApp DP without cropping?',
        answer: 'Yes. WhatsApp DP uses square images. You can fit your photo into a square canvas without losing any details.'
      }
    ],
    relatedCategoryIds: ['image-tools', 'utilities'],
    featuredToolIds: ['instagram-resizer', 'social-media-resizer']
  }
};

export function getCategorySeoContent(categoryId: string) {
  return categorySeoContent[categoryId] ?? null;
}
