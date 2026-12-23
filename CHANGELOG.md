# Changelog

## 2.0.0 - 2026-12-23

334 tools in 15 categories. 281 work entirely on the visitor's device.

### Added
- Hand-written guide text for 196 tools: how each one works, an example and common questions.
- Data note on every tool page: on device, internet, or AI on a server.
- Header search that handles typing mistakes, and a light catalogue that loads on demand.
- Reader blog submissions, with admin review and editing.

### Changed
- Home page JavaScript cut from 1.5 MB to 729 KB. The home page no longer runs constant animation.
- Fonts are served from our own site.
- Page titles and descriptions rewritten to fit search results.
- `demo-minifier` is now `code-minifier`, and `demo-formatter` is now `code-formatter`.
- The AI job description tool follows the job title given, and no longer assumes a senior role.
- The AI meta description tool no longer prints wrong character counts.

### Removed
Each old address redirects permanently.

| Removed tool | Now goes to |
| --- | --- |
| `jpg-png-converter`, `jpg-webp-converter` | Universal Image Converter |
| `pdf-password-remover` | PDF Unlocker |
| `pdf-signature-verifier` | PDF tools |
| `random-text-generator` | Lorem Ipsum Generator |
| `energy-cost-calculator` | Appliance Power Calculator |
| `fuel-efficiency-converter` | Fuel Economy Converter |
| `line-counter` | Word Counter |
| `trip-cost-calculator` | Road Trip Planner |

Also removed: about 40 unused source files and 4 unused packages.

### Fixed
- Text shared by all tools wrongly said that input to AI tools is never sent anywhere.
- Unit tests for 14 tools checked code that visitors never see. They now test the live components.
- Escape no longer clears your work, and keyboard focus stays inside open dialogs.
