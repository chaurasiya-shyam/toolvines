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

## What works in this candidate
- Photo compress/resize/crop/convert JPEG, PNG, WebP. Verified actual format, pixels and maximum decimal KB; impossible limits fail instead of silently shrinking or returning above cap. EXIF removed by fresh raster encoding.
- Photo/gallery or explicit Android system camera capture to PDF; one or many selected images and repeated captures (up to 20 total), letter-style pages. Native camera intermediate stored in private cache and deleted after read (8 MB limit); crop/rotate images before packing. Native automatic edge-detection/deskew deferred.
- PDF first-page preview, page navigation and bounded zoom, merge, extract/reorder/rotate pages, page to JPG, lossless compression (fails safely if requested limit cannot be achieved; not raster compression).
- Hindi/English OCR with bundled Tesseract 7 and two locked models; read only local files; review and save plain text. Not a verified identity or signature check.
- Application preparation with role, user-entered file-size and pixel rules, actual image header/decode/format or PDF validity and explicit user confirmation. No government claim, portal automation, credential fields or auto-submit.
- Age, pre-tax+GST, annual-rate EMI and local land area/factor calculators. Amount and unit always user-entered; no official land value/loan entitlement claims.
- Local task command recognition with shared recipes, English/Devanagari input, simple PDF/calc actions. Unknown or ambiguous commands return to tool selection.
- Native Save Copy through system ACTION_CREATE_DOCUMENT picker; Share via narrowly scoped cache FileProvider; Android explicit VIEW/SEND content URI imports require separate Open confirmation. File picker uses system WebView control. File import has 8 MB bridge limit; standard picker accepts bounded 20 MB files. App doesn't request broad storage permission.
- Hindi/English interface, persistent language, recent/favorite **tool IDs** only. No account, cloud document vault, ads/analytics SDK or API key in mobile candidate.

## Architecture
`src/main.jsx`: bilingual presentation, preferences, preview/result state and explicit file choices.
`src/core/pdf.js`: PDF.js 6.5.438 reader + matching worker and PDF-lib 1.17.1 manipulation.
`src/core/ocr.js`: lazy local Tesseract processing and fixed local worker/model paths.
`src/core/intent.js`: bounded typed-command adapter. `../../lib/local-work` holds shared parsing/calculator contracts; strict image engine reused in `lib/image-processing/browser.ts` (same as reviewed image-preparation integration).
`src/platform`: Capacitor web/native export/import adapters; Android Java plugins provide scoped OS intents and file save.
`android`: native shell, strict permissions, no mixed content/cleartext, no backup, no arbitrary remote bridge/URL, no private keys.
`scripts/assets.mjs`: generated local dependency assets with license notices; excluded from Git, packaged by build.
`tests`: synthetic Playwright mobile viewport coverage. Dedicated GitHub Actions workflow builds and tests package separately and produces APK/AAB.

## Release gates
See [SECURITY_AND_RELEASE.md](SECURITY_AND_RELEASE.md). Store launch is not verified by a passing browser build alone. Review licenses and model provenance, actual Android 7+/current physical devices, low-memory behavior, Hindi proofreading, OS share/save/open and camera fallback, accessible screen-reader behavior, cold first launch in airplane mode, Android signing setup and merged-manifest output. Native automatic scan/camera enhancement, PDF annotation/form editing, cloud sync, e-signature certification, billing, ads and iOS remain separate gated phases.

Existing source code versioned independently of this app; no main/dev push or production deployment from this draft candidate.
