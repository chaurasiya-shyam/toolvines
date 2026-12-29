# ToolVines Form Assistant (desktop browser integration)

**Release candidate for controlled testing, not a certified government filing service.** A local-first Manifest V3 side panel with deterministic document-text mapping, explicit human review, safe form filling, and the shared ToolVines image engine. It is separate from the public ChatGPT plugin and does not call a cloud LLM. There is no autonomous browsing/submission and no stored customer profile.

## Build and install

From the repository root with Node 22, frozen pnpm dependencies:

```sh
pnpm install --frozen-lockfile
node integrations/form-assistant/scripts/build.mjs
```

Load `integrations/form-assistant/dist` using Chrome or Edge Extensions → Developer mode → Load unpacked. Open a test form in a normal HTTPS tab (HTTP only on loopback for local testing), click the browser toolbar extension icon (grants temporary active-tab access), then press Find the fields. Tick the fields you want, confirm the website is trusted, and press Fill the ticked fields. Recheck the actual page and finish the form yourself. There are no broad host permissions. Opening from a side panel menu alone may not grant page access: click the toolbar icon again on the desired tab.

### Optional English and Hindi local OCR

A default build supports typed/pasted document text and image preparation. For an OCR-capable release, fetch the pinned Apache-2.0 model files at build time; the helper verifies SHA-256 of each raw model and license before saving compressed models.

```sh
node integrations/form-assistant/scripts/fetch-models.mjs /tmp/toolvines-ocr-models
TOOLVINES_OCR_LANG_DIR=/tmp/toolvines-ocr-models node integrations/form-assistant/scripts/build.mjs
```

On Windows PowerShell use `$env:TOOLVINES_OCR_LANG_DIR = 'C:\path\to\models'` before the second command. The build re-verifies the uncompressed model hashes, copies only local Tesseract.js worker and LSTM WASM assets from the frozen dependency tree, and includes license files. The generated output is ignored by Git. Runtime has no CDN model fetch, no remote OCR and no image upload to ToolVines; the extension CSP restricts network connections to its own origin. OCR is optional because bundles include the traineddata and WASM assets (~23 MB before packaging). OCR accepts JPEG/PNG/WebP only, not PDF. Correct OCR errors before scanning. The local parser supports `Label: value`, recognized label followed by a separate value line, and tab/multi-space columns; unsupported layouts must be edited manually. OCR may misread low-quality images; both languages need human validation.

## Supported workflow and safety boundaries

- Read only labels/metadata of accessible, empty, visible, enabled, supported inputs in the active top-level HTTPS page (HTTP only on loopback for local testing). Basic text, email, tel, date, number, textarea and single-select supported. No passwords, OTP, CAPTCHA, account numbers, government identification numbers, caste/religion, health data or other sensitive fields. Conservative heuristics deliberately skip some harmless fields too; they cannot guarantee discovery of every possible sensitive field, so never supply credentials or sensitive identifiers.
- Profile data and image bytes remain in the panel session, not persistent browser storage, telemetry, or server logs. The page receives reviewed values only on explicit fill; its own scripts can process values or initiate requests. Do not use on a website you do not trust.
- Exact label matches and a small curated English/Hindi alias table are suggestions, not model confidence predictions. Conflicting candidate values are not selected. No field checked by default. No inference of eligibility, status, caste, medical conditions, etc.
- Apply is one-shot, same tab/document/URL, within ten minutes, and rechecks every selected original DOM element before any fill. The actual associated form identity, action/method/target and encoding are bound to the scan; cross-origin actions and non-self targets are excluded. Existing values are not overwritten. Framework event handlers may change fields while filling; subsequent affected fields are skipped rather than forced. No click/submit, no payment, navigation, signing, credential handling or CAPTCHA bypass.
- The extension never attaches files automatically. Use the local image tool for normal photos and preview verified dimensions and bytes. Download for manual attachment, or separately scan and approve a clearly labeled single empty ordinary-photo input accepting the prepared MIME (maximum 2 MiB). Restricted document/signature/identity/medical fields and unsupported or hidden inputs are excluded. The target is bound to the current tab/document, one-shot token, node, MIME and form owner/destination; data is passed to the page only after specific approval. Local attachment is not proof of upload: page input/change handlers may transmit the file immediately, so verify the website. Both dimensions must be supplied together. Contain, cover (center crop), stretch, and optional manual source-pixel rectangle crop are supported. Maximum KB uses decimal 1 KB = 1000 bytes; unmet size cap is a failure, not an oversized download or hidden resize. No identity-document editing or original metadata preservation.
- No iframe, shadow-root, generic file input, checkbox, radio, hidden input, custom picker or nonstandard widget support. Multi-step forms require a fresh scan at each step. Web sites may disallow automation or reject values; use only where authorized and manually review. No live government portal has been tested or certified.
- Clear everything resets the panel; already-filled page values cannot be automatically withdrawn. Close panel to discard in-memory data. No persistent settings or encrypted vault in this version.

## Tests

```sh
node --test integrations/form-assistant/tests/*.test.mjs
node integrations/form-assistant/tests/browser-smoke.mjs
node integrations/form-assistant/tests/panel-smoke.mjs
node integrations/form-assistant/tests/extension-load.mjs
```

Install a full Playwright Chromium before browser tests (`pnpm exec playwright install chromium`). You can set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to an existing compatible browser. The DOM smoke uses a synthetic local form with actual browser execution. The panel smoke exercises built UI with a mocked extension bridge and verifies local file preparation and no outbound requests, and English OCR if models are bundled. The extension-load test requires extension-capable Chromium and verifies actual MV3 worker, permissions and panel lifecycle. It does not verify the toolbar permission grant.

### Manual release gates

1. Unpacked Chrome and Edge toolbar activation, same-tab and cross-tab scan/apply; browser restricted pages must fail closed. Load fixture form, verify all supported fields and excluded sensitive/filled/disabled fields.
2. Confirm a selected field changing after scan causes safe rejection. Check navigation, tab switch, framework rerenders, and dynamic custom controls.
3. Verify native browser email/date/required validation and exact numeric min/max constraints. Form submission counter must remain zero when no site auto-submit code is present. For a normal photo, test optional attachment, rejected sensitive/hidden/multiple/filled inputs, incompatible MIME, stale destination and manual download fallback.
4. With OCR release, read synthetic Hindi and English images without network; inspect OCR errors, check manual editing/clear, verify no telemetry. Review actual low-resolution samples only with permission.
5. Check photo generation for impossible byte cap, unsupported/animated image, invalid crop, cancellation, JPEG/PNG/WebP, and accessible focus/contrast.
6. Independently review Chrome Web Store privacy/Limited Use disclosure and exact portal terms; approve privacy notice and support contact before publishing. No government affiliation, acceptance guarantee, or unsupported universal form-automation claims.
