# ToolVines tool audit (rebrand, Dec 2026)

Status meaning: **keep** stays as its own tool; **merge** becomes a mode or preset of the kept tool named, and its URL 301s there (with the preset in the query where the engine supports it); **cut** is removed and its URL 301s to the nearest kept page; **explore** stays live but leaves the tools catalogue for a separate Explore (learn and play) section.

**Now: 312 tools. After: 206 tools in the toolkit + 17 Explore pages.** Merge 76, cut 13.

| Category | Now | Keep | Merge | Cut | Explore |
|---|---|---|---|---|---|
| Developer Tools | 77 | 36 | 39 | 2 | 0 |
| Finance Calculators | 39 | 32 | 7 | 0 | 0 |
| Calculators | 33 | 21 | 10 | 2 | 0 |
| Utilities | 32 | 27 | 3 | 2 | 0 |
| Image Tools | 25 | 19 | 6 | 0 | 0 |
| Land & Property Tools | 22 | 20 | 2 | 0 | 0 |
| AI Tools | 17 | 16 | 1 | 0 | 0 |
| Document Tools | 16 | 13 | 3 | 0 | 0 |
| PDF Tools | 15 | 14 | 1 | 0 | 0 |
| Earth, Geography & Simulation Tools | 10 | 0 | 0 | 6 | 4 |
| Social Media Tools | 8 | 5 | 2 | 1 | 0 |
| How It Works Explainers | 8 | 0 | 0 | 0 | 8 |
| Space & Astronomy Tools | 5 | 0 | 0 | 0 | 5 |
| Marketing Tools | 4 | 2 | 2 | 0 | 0 |
| Annotation Tools | 1 | 1 | 0 | 0 | 0 |
| **Total** | **312** | **206** | **76** | **13** | **17** |

Nothing is removed in code yet. Removal waits for a yes on this list. When it happens, each merged or cut id goes into `lib/catalog/retired-tools.json`, which already drives the Next.js redirects and the CloudFront edge 301 map, so no URL 404s.

## Merge (76)

| Tool | Category | Goes to | Why |
|---|---|---|---|
| Instagram Image Resizer (`instagram-resizer`) | Social Media Tools | `social-media-resizer` | One social resizer with a platform picker |
| Facebook Image Resizer (`facebook-resizer`) | Image Tools | `social-media-resizer` | One social resizer with a platform picker; old URLs open it with that platform selected |
| YouTube Image Resizer (`youtube-resizer`) | Image Tools | `social-media-resizer` | One social resizer with a platform picker; old URLs open it with that platform selected |
| LinkedIn Image Resizer (`linkedin-resizer`) | Image Tools | `social-media-resizer` | One social resizer with a platform picker; old URLs open it with that platform selected |
| Twitter X Image Resizer (`twitter-resizer`) | Image Tools | `social-media-resizer` | One social resizer with a platform picker; old URLs open it with that platform selected |
| Photo EXIF Data Viewer (`exif-viewer`) | Image Tools | `image-metadata-viewer` | Same EXIF data shown twice |
| SVG to PNG Converter (`svg-to-png`) | Image Tools | `universal-image-converter` | Converter handles SVG input |
| PDF Page Extractor (`pdf-page-extractor`) | PDF Tools | `pdf-splitter` | Extracting pages is what the splitter does |
| Text and Line Reverser (`text-reverser`) | Document Tools | `text-sorter` | Too basic alone; reverse order becomes an option in Text Sorter |
| Word & Character Counter (`character-counter`) | Document Tools | `word-counter-pro` | Two counters doing the same job |
| Markdown to HTML Converter (`markdown-to-html`) | Document Tools | `markdown-editor` | Editor exports HTML |
| AI Code Documentation Writer (`ai-documentation-generator`) | AI Tools | `readme-generator` | Docs and README writer are one developer docs tool |
| BMR Calculator (`bmr-calculator`) | Calculators | `calorie-calculator` | Calorie calculator already computes BMR |
| Ideal Weight Calculator (`ideal-weight-calculator`) | Calculators | `bmi-calculator` | Ideal weight shows as a result of the BMI calculator |
| Water Intake Calculator (`water-intake-calculator`) | Calculators | `calorie-calculator` | Daily intake targets belong in one nutrition calculator |
| Fuel Cost Calculator (`fuel-cost-calculator`) | Calculators | `mileage-calculator` | Mileage and fuel cost are one calculator |
| Home Loan EMI Calculator (`home-loan-emi-calculator`) | Finance Calculators | `emi-calculator` | Same EMI maths; old URLs open EMI calculator with the loan type preset |
| Construction Aggregate Calculator (`aggregate-calculator`) | Land & Property Tools | `concrete-calculator` | Aggregate quantity is part of the concrete mix result |
| Inverter Battery Backup Calculator (`battery-backup-calculator`) | Calculators | `inverter-calculator` | One Inverter, UPS & Battery Backup calculator |
| UPS Power Sizing Calculator (`ups-calculator`) | Calculators | `inverter-calculator` | One Inverter, UPS & Battery Backup calculator |
| EV Charging Cost Calculator (`ev-charging-cost-calculator`) | Calculators | `ev-savings-calculator` | One EV cost calculator |
| Car Loan EMI Calculator (`car-loan-calculator`) | Finance Calculators | `emi-calculator` | Same EMI maths; old URLs open EMI calculator with the loan type preset |
| Two Wheeler Loan Calculator (`bike-loan-calculator`) | Finance Calculators | `emi-calculator` | Same EMI maths; old URLs open EMI calculator with the loan type preset |
| Selling Price Calculator (`selling-price-calculator`) | Finance Calculators | `product-margin-calculator` | Selling price is the margin calculator run backwards |
| TikTok Engagement Estimator (`tiktok-engagement-calculator`) | Social Media Tools | `instagram-engagement-calculator` | One engagement calculator with a platform picker |
| Marketing CPM Cost Calculator (`cpm-calculator`) | Marketing Tools | `roas-calculator` | One Ad Metrics calculator: CPM, CTR, ROAS together |
| Click-Through Rate (CTR) Calculator (`ctr-calculator`) | Marketing Tools | `roas-calculator` | One Ad Metrics calculator: CPM, CTR, ROAS together |
| Profit Forecast Modeler (`profit-forecast-calculator`) | Finance Calculators | `burn-rate-calculator` | Forecast and runway are one startup planning tool |
| Business Quote PDF Generator (`quote-generator`) | Finance Calculators | `invoice-generator` | One Invoice & Quote maker with a document-type switch |
| Academic Marks Percentage Calculator (`marks-percentage-calculator`) | Calculators | `percentage-calculator` | Duplicate of the percentage calculator |
| Daily Protein Intake Calculator (`protein-intake-calculator`) | Calculators | `calorie-calculator` | Daily intake targets belong in one nutrition calculator |
| Pregnancy Week Tracker (`pregnancy-week-calculator`) | Calculators | `pregnancy-due-date-calculator` | Due date and current week are one pregnancy calculator |
| JSON Validator (`json-validator`) | Developer Tools | `json-formatter` | Formatter already validates, minifies, shows a tree and escapes; one strong JSON tool beats six thin ones |
| JSON Minifier (`json-minifier`) | Developer Tools | `json-formatter` | Formatter already validates, minifies, shows a tree and escapes; one strong JSON tool beats six thin ones |
| JSON Viewer (`json-viewer`) | Developer Tools | `json-formatter` | Formatter already validates, minifies, shows a tree and escapes; one strong JSON tool beats six thin ones |
| JSON Merge (`json-merge`) | Developer Tools | `json-compare` | Same two-document input; becomes a mode of JSON Compare |
| JSON Patch Generator (`json-patch-generator`) | Developer Tools | `json-compare` | Same two-document input; becomes a mode of JSON Compare |
| JSON Unflatten (`json-unflatten`) | Developer Tools | `json-flatten` | Flatten and unflatten are one tool with a toggle |
| JSON Escape (`json-escape`) | Developer Tools | `json-formatter` | Formatter already validates, minifies, shows a tree and escapes; one strong JSON tool beats six thin ones |
| JSON Unescape (`json-unescape`) | Developer Tools | `json-formatter` | Formatter already validates, minifies, shows a tree and escapes; one strong JSON tool beats six thin ones |
| JSON Key Extractor (`json-key-extractor`) | Developer Tools | `json-search` | Query, pick keys and filter arrays in one place |
| JSON Array Tool (`json-array-tool`) | Developer Tools | `json-search` | Query, pick keys and filter arrays in one place |
| JSON to Zod (`json-to-zod`) | Developer Tools | `json-to-typescript` | One JSON to Types/Code tool with a language picker; old URLs open it with that language selected |
| JSON to GraphQL (`json-to-graphql`) | Developer Tools | `json-to-typescript` | One JSON to Types/Code tool with a language picker; old URLs open it with that language selected |
| JSON to Prisma (`json-to-prisma`) | Developer Tools | `json-to-typescript` | One JSON to Types/Code tool with a language picker; old URLs open it with that language selected |
| JSON to CSharp (`json-to-csharp`) | Developer Tools | `json-to-typescript` | One JSON to Types/Code tool with a language picker; old URLs open it with that language selected |
| JSON to Java (`json-to-java`) | Developer Tools | `json-to-typescript` | One JSON to Types/Code tool with a language picker; old URLs open it with that language selected |
| JSON to Python (`json-to-python`) | Developer Tools | `json-to-typescript` | One JSON to Types/Code tool with a language picker; old URLs open it with that language selected |
| JSON to Go (`json-to-go`) | Developer Tools | `json-to-typescript` | One JSON to Types/Code tool with a language picker; old URLs open it with that language selected |
| JSON to Rust (`json-to-rust`) | Developer Tools | `json-to-typescript` | One JSON to Types/Code tool with a language picker; old URLs open it with that language selected |
| YAML to JSON (`yaml-to-json`) | Developer Tools | `json-to-yaml` | One two-way JSON and YAML converter |
| XML to JSON (`xml-to-json`) | Developer Tools | `json-to-xml` | One two-way JSON and XML converter |
| CSV to JSON (`csv-to-json`) | Developer Tools | `json-to-csv` | One two-way JSON and CSV converter |
| Excel to JSON (`excel-to-json`) | Developer Tools | `json-to-excel` | One two-way JSON and Excel converter |
| YOLO to COCO (`yolo-to-coco`) | Developer Tools | `coco-to-yolo` | One annotation format converter with from/to pickers |
| LabelMe to YOLO (`labelme-to-yolo`) | Developer Tools | `coco-to-yolo` | One annotation format converter with from/to pickers |
| YOLO to LabelMe (`yolo-to-labelme`) | Developer Tools | `coco-to-yolo` | One annotation format converter with from/to pickers |
| YOLO Validator (`yolo-validator`) | Developer Tools | `coco-validator` | One dataset validator for both formats |
| Dataset Merger (`dataset-merger`) | Developer Tools | `annotation-viewer` | Merging datasets belongs inside the annotation suite |
| SHA-256 Hash Generator (`sha256-generator`) | Developer Tools | `hash-generator` | Hash Generator already does SHA-256 and MD5 |
| MD5 Hash Generator (`md5-generator`) | Developer Tools | `hash-generator` | Hash Generator already does SHA-256 and MD5 |
| Password Strength Evaluator (`password-strength-checker`) | Developer Tools | `password-generator` | Strength meter sits beside the generator |
| JSON Web Token (JWT) Generator (`jwt-generator`) | Developer Tools | `jwt-decoder` | One JWT tool: decode, verify and sign |
| URL Parser & Parameter Extractor (`url-parser`) | Developer Tools | `url-encoder` | One URL toolkit: encode, decode and parse |
| XML Validator and Linter (`xml-validator`) | Developer Tools | `xml-formatter` | Formatter validates while it formats |
| YAML Validator and Linter (`yaml-validator`) | Developer Tools | `json-to-yaml` | Validation is part of the YAML converter |
| CSV Formatter and Cleaner (`csv-formatter`) | Developer Tools | `csv-viewer` | View, clean and export CSV in one place |
| CURL Command Line Generator (`curl-generator`) | Developer Tools | `api-request-builder` | Request builder exports cURL |
| CSS Glassmorphism Generator (`glassmorphism-generator`) | Developer Tools | `css-box-shadow-generator` | Style presets of the shadow generator, not separate products |
| CSS Neumorphism Generator (`neumorphism-generator`) | Developer Tools | `css-box-shadow-generator` | Style presets of the shadow generator, not separate products |
| CSS Button Style Generator (`css-button-generator`) | Developer Tools | `css-box-shadow-generator` | Style presets of the shadow generator, not separate products |
| Batch Timestamp Converter (`batch-timestamp-converter`) | Utilities | `unix-timestamp-converter` | Batch mode of the timestamp converter |
| Military Time Converter (`military-time-converter`) | Utilities | `time-duration-calculator` | Time format conversions inside one time calculator |
| Decimal Time Converter (`decimal-time-converter`) | Utilities | `time-duration-calculator` | Time format conversions inside one time calculator |
| Property & Construction Calculator (`property-construction-calculators`) | Land & Property Tools | `construction-cost-calculator` | A hub page duplicating the construction cost estimator |
| Salary Calculator (`salary-calculator`) | Finance Calculators | `advanced-salary-calculator` | Two salary calculators confuse users; keep the complete one |

## Cut (13)

| Tool | Category | Goes to | Why |
|---|---|---|---|
| Thumbnail Aspect Ratio Calculator (`thumbnail-aspect-ratio-calculator`) | Social Media Tools | `social-media-resizer` | Too basic; aspect ratios live inside the resizer |
| Student Rank Predictor Tool (`rank-predictor`) | Calculators | `percentage-calculator` | Rank predictions cannot be accurate without official data; a trust risk for a serious brand |
| Life Timeline Simulator (`life-timeline-simulator`) | Calculators | `age-calculator` | Novelty page; age calculator already shows life milestones |
| SVG Blob Shape Generator (`svg-blob-generator`) | Developer Tools | `css-gradient-generator` | Decorative toy generators, low value next to the core toolkit |
| SVG Vector Wave Generator (`svg-wave-generator`) | Developer Tools | `css-gradient-generator` | Decorative toy generators, low value next to the core toolkit |
| Leap Year Checker (`leap-year-checker`) | Utilities | `week-number-finder` | Too basic to stand as a product page |
| Random Curiosity Generator (`random-curiosity-generator`) | Utilities | `/categories/explainers` | Random content, not a tool |
| What If Earth Stopped Spinning Simulator (`what-if-earth-stopped-spinning`) | Earth, Geography & Simulation Tools | `/categories/earth-simulation-tools` | Speculative fun pages with thin content; off-brand for a serious toolkit |
| What If Moon Disappeared Simulator (`what-if-moon-disappeared`) | Earth, Geography & Simulation Tools | `/categories/earth-simulation-tools` | Speculative fun pages with thin content; off-brand for a serious toolkit |
| What If Gravity Doubled Simulator (`what-if-gravity-doubled`) | Earth, Geography & Simulation Tools | `/categories/earth-simulation-tools` | Speculative fun pages with thin content; off-brand for a serious toolkit |
| What If Earth Was Twice Bigger Simulator (`what-if-earth-was-twice-bigger`) | Earth, Geography & Simulation Tools | `/categories/earth-simulation-tools` | Speculative fun pages with thin content; off-brand for a serious toolkit |
| What If Humans Lived 200 Years Simulator (`what-if-humans-lived-200-years`) | Earth, Geography & Simulation Tools | `/categories/earth-simulation-tools` | Speculative fun pages with thin content; off-brand for a serious toolkit |
| What If Dinosaurs Never Went Extinct Simulator (`what-if-dinosaurs-never-went-extinct`) | Earth, Geography & Simulation Tools | `/categories/earth-simulation-tools` | Speculative fun pages with thin content; off-brand for a serious toolkit |

## Move to Explore (17)

| Tool | Category | Goes to | Why |
|---|---|---|---|
| Satellite Tracker & Orbit Visualizer (`satellite-tracker`) | Space & Astronomy Tools | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| Birthday Universe Explorer (`birthday-universe-explorer`) | Space & Astronomy Tools | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| Sky At Your Birth Constellation Map (`sky-at-your-birth`) | Space & Astronomy Tools | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| Solar System 3D Explorer (`solar-system-explorer`) | Space & Astronomy Tools | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| Rocket Launch Profile Simulator (`rocket-launch-simulator`) | Space & Astronomy Tools | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| How Internet Works Explainer (`how-internet-works`) | How It Works Explainers | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| How HTTPS Works Explainer (`how-https-works`) | How It Works Explainers | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| How GPS Works Explainer (`how-gps-works`) | How It Works Explainers | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| How UPI Works Explainer (`how-upi-works`) | How It Works Explainers | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| How Cloud Computing Works Explainer (`how-cloud-computing-works`) | How It Works Explainers | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| How Banks Create Money Explainer (`how-banks-create-money`) | How It Works Explainers | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| Human Body 3D Anatomical Explorer (`human-body-explorer`) | How It Works Explainers | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| Geological Earth History Timeline (`earth-history-timeline`) | How It Works Explainers | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| Earth Day & Night Simulator (`earth-day-night-simulator`) | Earth, Geography & Simulation Tools | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| Antipode Finder Map (`antipode-finder`) | Earth, Geography & Simulation Tools | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| World Population Simulator (`world-population-simulator`) | Earth, Geography & Simulation Tools | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |
| Country Statistics & Comparison Engine (`country-stats`) | Earth, Geography & Simulation Tools | same URL, Explore section | Fun/learning content: moves out of the toolkit into a separate Explore section, URL stays the same |

## Keep (206)

- **Image Tools** (19): Image Resizer, Image Compressor, Universal Image Converter, Image Collage Maker, Image Cropper Tool, Image Rotator and Flipper, Image Watermark Overlay, Solid Background Remover, Image Metadata Viewer, Image Color Palette Extractor, Dynamic QR Code Generator, QR Code Scanner and Reader, Barcode Label Generator, Screenshot & Mockup Suite, Interactive Image Diff Viewer, Image to Text (OCR), Image Upscaler, Image to PDF, PDF to Images
- **Social Media Tools** (5): Social Media Resizer, YouTube Tag & Keyword Generator, YouTube Title Pattern Creator, Instagram Engagement Estimator, Creator Hashtag Generator
- **PDF Tools** (14): PDF Merger, PDF File Compressor, PDF Splitter - Extract PDF Pages Online, PDF Page Rotator, PDF Page Remover, PDF Unlocker, PDF Password Protector, PDF Watermark Overlay, PDF Page Numbering Tool, PDF Metadata Inspector, PDF Text Extractor (OCR), Sign PDF Online, Word to PDF, PDF to Word
- **Document Tools** (13): Document Text Cleaner, Word Counter, Case Converter Pro, Duplicate Line Remover, Alphabetical Text Sorter, URL Slug Generator, Visual Text Diff Checker, Text Find & Replace Tool, Regex Tester and Evaluator, Markdown Live Editor, HTML to Markdown Converter, Lorem Ipsum Generator, Open Word / Docs Online
- **AI Tools** (16): AI Text Summarizer, AI Paragraph Rewriter, AI Commit Message Generator, AI Project README Generator, AI User Story Generator, AI SQL Query Generator, AI Bash Command Generator, AI Excel Formula Generator, AI Meta Description Writer, AI Blog Title Generator, AI Meeting Notes Summarizer, AI Prompt Generator, AI Smart Email Writer, AI Cover Letter Generator, AI Job Description Writer, AI SOP Template Generator
- **Calculators** (21): Advanced Age & Life Milestones Calculator, BMI Calculator, Calorie Calculator, Body Fat Calculator, Pregnancy Due Date Calculator, Ovulation Calculator, GPA Calculator, CGPA Calculator, Percentage Calculator, Grade Calculator, Attendance Calculator, YouTube Earnings Calculator, LTV:CAC Ratio Calculator, SaaS MRR & Pricing Modeler, Business Valuation Calculator, Solar Panel System Calculator, Home Inverter Sizing Calculator, Electricity Bill & Appliance Power Calculator, Fuel Mileage Calculator, EV Cost Savings Calculator, Road Trip Planner Calculator
- **Finance Calculators** (32): Rent vs Buy Calculator, Home Down Payment Calculator, Mortgage Loan Calculator, Vehicle Depreciation Calculator, Car Affordability Calculator, Amazon Seller Fee Calculator, Flipkart Seller Fee Calculator, Shopify Profit Calculator, Profit Margin Calculator, Business Break-even Calculator, Return on Investment (ROI) Calculator, Sales Commission Calculator, E-commerce Shipping Cost Estimator, Multi-Marketplace Profit Modeler, Burn Rate & Runway Calculator, Business Invoice PDF Generator, EMI Calculator, Loan Eligibility Calculator, SIP Calculator, SWP Calculator, FD Calculator, RD Calculator, CAGR Calculator, Inflation Calculator, Compound Interest Calculator, GST Calculator, Advanced Salary & In-Hand Calculator, Income Tax Calculator (India), PF, ESI & Payroll Cost Calculator, Retirement Corpus, Switch & ESOP Calculator, Freelancer Tax & TDS Calculator, Goals, Lumpsum & XIRR Wealth Builder
- **Land & Property Tools** (20): Property Tax Calculator, Rental Yield Calculator, Property Appreciation Calculator, Construction Cost Estimator, Home Renovation Estimator, Interior Design Cost Estimator, Concrete Volume Calculator, Cement Brick Mortar Calculator, Construction Sand Calculator, Wall Brick & Mortar Calculator, Floor & Wall Tile Calculator, Wall Paint Quantity Calculator, Rebar Steel Weight Calculator, Excavation Soil Calculator, Wall Plaster Cost Estimator, Universal Land Unit Converter, State Bigha Converter, Land Area Calculator, Survey & GIS Coordinate Converter, Stamp Duty & Registration Calculator
- **Utilities** (27): YouTube Thumbnail Link Extractor, Temperature Converter, World Clock, Meeting Timezone Coordinator, Unix Timestamp Converter, Business Days Calculator, Days Countdown Timer, Time Duration Calculator, Week Number Finder, Time Card Calculator, Flight & Jet Lag Optimizer, Hijri ↔ Gregorian Converter, Length Converter Pro, Weight Converter Pro, Volume Converter Pro, Speed and Velocity Converter, Pressure Unit Converter, Energy Converter Pro, Power Unit Converter, Torque Unit Converter, Density Converter Pro, Fuel Efficiency Converter, Data Storage and Bytes Converter, Frequency Converter Pro, Angle Converter Pro, Area Converter Pro, Currency Converter Pro
- **Marketing Tools** (2): Influencer Campaign Rate Estimator, Return on Ad Spend (ROAS) Calculator
- **Developer Tools** (36): JSON Formatter, JSON Compare, JSON Search, JSON Flatten, JSON Schema Generator, JSON to TypeScript, JSON to YAML, JSON to XML, JSON to CSV, JSON to Excel, COCO to YOLO, COCO Validator, URL Encoder/Decoder, Base64 Encoder & Decoder, AES Symmetric Encryption/Decryption, HMAC Signature Generator, Cryptographic Hash Generator, UUID/GUID Code Generator, Secure Password Generator, JSON Web Token (JWT) Decoder, HTML Formatter and Beautifier, CSS Formatter and Beautifier, JavaScript Formatter & Minifier, SQL Query Formatter, XML Formatter and Beautifier, Interactive CSV Viewer, REST API Request Builder, HTTP Header Parser & Inspector, User Agent Parser & Analyzer, Color Picker & Hex Converter, WCAG Color Contrast Checker, CSS Box Shadow Generator, CSS Gradient Code Generator, CSS Flexbox Layout Playground, CSS Grid Code Generator, CSS Keyframe Animation Builder
- **Annotation Tools** (1): Universal Annotation Tool & Dataset Builder
