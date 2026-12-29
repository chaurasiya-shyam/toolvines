# Changelog

## 2.1.0 - 2026-12-30

279 tools in 14 categories. 250 work entirely on the visitor's device.

### Added
- PDF viewer and Word viewer: search, zoom, print, locked files.
- PDF to Word keeps headings, tables, pictures, bold, colours and page breaks, and reads scanned pages. Word to PDF keeps the page layout and Hindi text.
- PDF compressor with quality levels and a size limit.
- Android app rebuilt: 15 tools in English and Hindi that work without internet (`apps/mobile`).

### Changed
- New name mark, colours and page layout. The tool is at the top of every tool page.
- Collage maker, social media crop, world clock, space, earth and explainer tools rebuilt.
- Blog rewritten: 12 practical guides.

### Removed
- Weak and duplicate tools. Each old address redirects; the list is `lib/catalog/retired-tools.json`.

## 2.0.0 - 2026-12-23

312 tools in 15 categories. 263 work entirely on the visitor's device.

### Added
- Hand-written guide text for 196 tools: how each one works, an example and common questions.
- Data note on every tool page: on device, internet, or AI on a server.
- Header search that handles typing mistakes, and a light catalogue that loads on demand.
- Reader blog submissions, with admin review and editing.

### Changed
- Home page JavaScript cut from 1.5 MB to 729 KB. The home page no longer runs constant animation.
- Fonts are served from our own site.
- Page titles and descriptions rewritten to fit search results.
- All 17 AI tools share one new workspace: form, answer, change requests, earlier versions, stop button and safety warnings.
- Tools no longer show rows of tabs. A menu above each tool lists related tools, and each page shows only its own tool.
- Category pages show real questions and answers instead of repeated filler text.

### Removed
Each old address redirects permanently.

| Removed tool | Now goes to |
| --- | --- |
| `demo-minifier`, `demo-formatter`, `code-minifier`, `code-formatter` | `js-formatter` |
| `pdf-signature-verifier` | `category: pdf-tools` |
| `pdf-password-remover` | `pdf-unlocker` |
| `random-text-generator` | `lorem-ipsum-generator` |
| `energy-cost-calculator`, `electricity-bill-calculator` | `power-consumption-calculator` |
| `fuel-efficiency-converter` | `fuel-economy-converter` |
| `line-counter`, `reading-time-calculator`, `keyword-density-checker` | `word-counter-pro` |
| `remove-extra-spaces`, `remove-empty-lines` | `doc-text-cleaner` |
| `regex-generator` | `regex-tester` |
| `trip-cost-calculator` | `road-trip-planner-calculator` |
| `jpg-png-converter`, `jpg-webp-converter` | `universal-image-converter` |
| `batch-image-compressor` | `image-compressor` |
| `prompt-refiner` | `prompt-generator` |
| `ai-action-item-extractor` | `meeting-notes-summarizer` |
| `margin-calculator`, `profit-calculator` | `product-margin-calculator` |
| `tax-calculator` | `advanced-tax-calculator` |
| `startup-runway-calculator` | `burn-rate-calculator` |
| `solar-roi-calculator` | `solar-panel-calculator` |
| `kw-to-hp-converter` | `power-converter` |
| `exam-score-predictor` | `grade-calculator` |
| `study-hours-calculator` | `category: calculators` |
| `professional-construction-calculator` | `concrete-calculator` |
| `plot-subdivision-calculator`, `fence-length-calculator` | `land-area-calculator` |
| `road-setback-calculator`, `building-coverage-calculator` | `property-construction-calculators` |
| `land-levelling-calculator`, `site-development-calculator` | `excavation-calculator` |
| `internet-route-simulator` | `how-internet-works` |
| `flood-simulator` | `category: earth-simulation-tools` |

Also removed: about 40 unused source files and 4 unused packages.

### Fixed
- AI tools failed for every visitor from 18 December 2026: the page sent choices the server refused, then showed prepared text instead of an error. A test now checks every choice against the server's rules.
- When the AI is unavailable, the page says so. It no longer shows made-up answers.
- Landing pages such as “compress image to 50 KB” now open the tool with that value already set.
- Text shared by all tools wrongly said that input to AI tools is never sent anywhere.
- Unit tests for 14 tools checked code that visitors never see. They now test the live components.
- Maps no longer show “API KEY REQUIRED”. They now use OpenStreetMap instead of CARTO.
- JSON Merge and JSON Patch show their result on the page.
- Escape no longer clears your work, and keyboard focus stays inside open dialogs.
