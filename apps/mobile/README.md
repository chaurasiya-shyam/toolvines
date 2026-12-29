# ToolVines Mobile (Android release candidate)
A separate offline-first Capacitor 8 + Vite/React app, implementing the high-intent document/photo workflows. The existing ToolVines Next.js website, blog, AdSense, consent and AWS deployment are unchanged.

## Build and test
Node 22 LTS and Java 21; Android Gradle platform 36 and SDK tools as selected by the generated Capacitor platform. Use the **isolated** npm lockfile so the root pnpm 9 website lockfile doesn't need changing.
```sh
cd apps/mobile
npm ci --ignore-scripts
npm run build
npx playwright install --with-deps chromium
npm test
npm run android
cd android
./gradlew --no-daemon :app:assembleDebug :app:bundleRelease :app:lintDebug
```
`npm run build` copies immutable local OCR models/worker, PDF CMaps, fonts and WASM from the locked dependencies. Do not manually add CDN endpoints. Both Gradle and Node package retrieval need internet at build time; no runtime AI API is needed. CI installs the official Android SDK Linux command-line tools with the published SHA-256 from https://developer.android.com/studio/#command-line-tools-only and the exact API 36 platform before Gradle. The official API37 SDK catalog was unavailable on the observed CI runner, so the supported Capacitor 8/API36 pairing is used rather than lowering Capacitor 9’s requested platform. New Play apps currently require API36 or higher: https://support.google.com/googleplay/android-developer/answer/11926878 . Android code is kept in this repository; do not rerun `cap add` over it.

Debug APK is for internal testing; release bundle is unsigned, requires owner-managed Play App Signing and organization developer account verification. No credentials are checked in. Do not publish without user approval and device/review gates.

## What the app does
Fifteen tools, in English and Hindi, all working without internet:

- **Read:** open PDF and Word files, zoom, find a word, turn pages, open locked PDFs with their password.
- **PDF to Word** and **Word to PDF.** Scanned pages can be read as text first (Hindi and English).
- **PDF:** make smaller, join, arrange/turn/remove pages, save a page as a photo, photos to PDF.
- **Photo:** crop, resize, convert, and stay under a KB limit. The result is checked and never goes over the limit.
- **Copy text** from a photo or PDF. Check it before use: recognition makes mistakes.
- **Form check:** compares a photo or PDF with the size rules the user types in. It does not know any portal's rules.
- **Calculators:** age, EMI, GST, land area.

Files come from the file picker, the camera, or Android's Share and Open screens. Results leave only through Save or Share. Limits: 50 MB a file, 300 PDF pages.

Not included: automatic scan edge detection, filling PDF forms, accounts, cloud storage, ads, iOS.

## Code
- `src/main.jsx` home screen, language, moving between tools. `src/strings.js` holds all English and Hindi text.
- `src/tools.jsx`, `src/photo.jsx`, `src/viewers.jsx` the tools; `src/ui.jsx` shared parts.
- `src/core/pdf.js` reading with PDF.js; `pdf-mutations.worker.js` changing with pdf-lib; `documents.js` Word; `ocr.js` text recognition.
- Shared with the website: `lib/document`, `lib/pdf/compress-browser.ts`, `lib/image-processing/browser.ts`, `lib/local-work`.
- `src/platform` saving, sharing, opening and camera; `android` the native shell and its three small plugins.
- `scripts/assets.mjs` copies models, fonts and WASM from the locked packages at build time.
- `tests` Playwright on a phone-sized screen.

## Release gates
See [SECURITY_AND_RELEASE.md](SECURITY_AND_RELEASE.md). Store launch is not verified by a passing browser build alone. Review licenses and model provenance, actual Android 7+/current physical devices, low-memory behavior, Hindi proofreading, OS share/save/open and camera fallback, accessible screen-reader behavior, cold first launch in airplane mode, Android signing setup and merged-manifest output. Native automatic scan/camera enhancement, PDF form editing, cloud sync, e-signature certification, billing, ads and iOS remain separate gated phases.

Existing source code versioned independently of this app; no main/dev push or production deployment from this draft candidate.
