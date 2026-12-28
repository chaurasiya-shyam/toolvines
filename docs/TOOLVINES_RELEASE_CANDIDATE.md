# ToolVines 2027 release candidate handoff

This is a **review candidate** for the synced ToolVines 2.0 `dev` baseline (17823839), not a production or Play Store release. The consolidated PR is the review target; do not merge component PRs separately. The previous original Form Assistant PR #99 remains unchanged. No ad publisher IDs, payment credentials, signing keys, live model calls, production deployments or store submissions are included.

## Architecture and boundaries

- `apps/mobile/`: bundled, Android-first Capacitor app, independent locked npm package and native Gradle project; manual content URI imports, bounded private camera/output files, explicit save/share, no remote WebView, broad storage permission, cloud document handling, ads or runtime INTERNET permission. Native release AAB is unsigned; debug APK is for testing only. Browser smoke suite is independent from device/instrumented tests.
- `lib/image-processing/browser.ts`: shared strict raster execution and output verification for web, Android, extension and MCP widget. No silent reduction of dimensions or returning a file above its byte cap. `lib/local-work`: shared typed intent and calculator rules; manual user-reviewed form requirements. PDF operations use bounded browser workers or explicitly safe loader with matched PDF.js assets. No unsupported certificate signing or acceptance promise.
- `/hi` and `/local-work`: focused task-execution workspace with bilingual UI, honest EN-only catalog/policy fallback, language preference, explicit discard confirmation and actual local document/photo/rural calculator actions. This is not a fully translated 312-tool website; expand only with human-reviewed translations, locale/SEO and accessibility tests. All existing English URLs preserved.
- `integrations/form-assistant`: least-privilege local browser extension; review each field, no OTP/caste/ID/credential extraction or automated submission. `integrations/chatgpt`: local-file-only recipe widget; separate MCP release workflow and account review. This is not a published ChatGPT app or automatic attachment integration.
- Trust boundary: PDF.js 6.5.438 and matching local worker/assets, sensitive workspace hard-navigation guard preventing replay/ad scripts from sharing document DOM, consent-gated and minimized telemetry, no private file names/URLs/raw exception logs, bounded request bodies, signed expiring cookies, rate-limited admin and durable per-provider-attempt budget admission. Preserve existing dev ad setup but do not enable it without approved account/consent.

## Release verification commands

Node minimum 22.13 (Node 22 LTS recommended), pnpm 9; isolated mobile uses npm lockfile and Java/Android SDK as documented in its README. Verify exact commit in GitHub Actions, not a prior branch result.

- `pnpm install --frozen-lockfile`; `pnpm typecheck`; `pnpm lint`; `pnpm validate-tools`; `pnpm test`; `pnpm audit-tools`; `pnpm audit-seo`; `pnpm smoke-routes`; `pnpm build`; `pnpm seo-render-smoke`; install Playwright browsers, `pnpm test:pdf-renderer`, `node scripts/test-private-workspace.mjs`, `pnpm test:e2e`.
- Distinct `toolvines-integrations.yml`: pinned OCR assets, real Chromium MV3 extension and MCP service/widget, artifact; no store/host deployment.
- Distinct `toolvines-mobile.yml`: isolated npm ci, code format/lint/type checks, audit high/critical, production bundle, real Chromium mobile tests, native SDK36 Gradle APK/AAB/lint, manifest permission inspection and artifact. Test actual device file picker, incoming VIEW/SEND, camera, Save/Share, permissions denied, offline cold-start and 2–3 GB RAM before production. Sign AAB under approved Play App Signing process; never commit signing key.
- Root lockfile was merged and normalized with pnpm9; `pnpm install --lockfile-only --frozen-lockfile` passed. Exact combined lock audit on 2026-12-28 found **0 production advisories** and **2 moderate dev-only minimatch advisories**, no high/critical; do not mask them with an incompatible major override. See `SERVER_SECURITY_HARDENING.md`. Isolated mobile and MCP audits reported no production advisories. Recheck before each release. Security audit is registry-dependent, not a proof of safety.

## Review findings and gates

Independent review repeatedly found and fixed PDF evaluator/version risk, untrusted file predecode before preflight, stale AI quota state, missing server-side cookie expiry, fail-open/racy AI spend controls, raw telemetry data and ad/replay SPA transitions. Android review identified cache cleanup/concurrent export, native camera FileProvider scope, SDK availability and supported stable API target; native and browser checks are required on exact combined head. No own cryptographic algorithm: use platform controls, high-entropy signing secrets, TLS and established crypto. NIST standardized ML-KEM/ML-DSA/SLH-DSA; CloudFront supports hybrid key exchange on TLS 1.3 clients, but actual negotiation, deployment config and signing migration must be verified by the owner. No quantum-safe certification or 100/100 promise.

## Acceptance still requires human / operational evidence

- Real-world Android low-RAM devices, camera/SAF/URI permissions and share receivers; reliable OCR Hindi with real correctly consented sample documents (synthetic Hindi and English fixtures are not accuracy certification), accessibility including TalkBack, app background/restart/cancel and low-storage. Browser and native build success alone are not device QA.
- Native full iOS app pending. Android Play organization/account/D-U-N-S, store disclosures, release signing/keys, privacy review and publisher consent required before submission. No publishing until explicit approval.
- Full web Hindi translation beyond targeted live workflows, human linguistic QA, translations of privacy and policies; preserve current SEO. Verify no third-party requests on sensitive workflows in the deployed environment, actual analytics consent behavior and ad seller account. No claims of government affiliation, official eligibility/portal submission, file acceptance or active revenue.
- Verify production signing secrets, reliable Redis/Dynamo shared rate/budget backend, HTTPS ingress, no sensitive logs, revocation/MFA and real billed token invoices before activating paid cloud AI. No provider call made in these tests. Estimated cost controls cannot certify invoice totals.
- For a release review score, score actual scoped features, architecture/reuse, trust/security, tested reliability/localization, operational readiness separately; deduct for mandatory unverified gates. A successful CI run is not permission to merge or publish. Report exact CI results and artifact hashes/links with the final review.

## Before promoting `dev` to `main` (production deploy)

A push to `main` runs `deploy-aws.yml`. Check these first:

- `TV_ORIGIN_VERIFY_SECRET` (also signs AI session cookies) and, if used, `TV_ADMIN_ANALYTICS_SECRET` must each be at least 32 bytes. `infra/bin/toolvines.ts` now stops the CDK deploy otherwise, because the runtime refuses shorter signing secrets in production and AI or admin login would return 503.
- Cookie format v2 invalidates every existing v1 cookie once: users get a new AI session and admins sign in again.
- `ALLOWED_AI_HOSTS` entries are accepted over HTTPS only in production; plain HTTP is allowed for them only outside production (loopback always works).
- AI fallback models were moved off shut-down models: Gemini `gemini-2.5-flash-lite` then `gemini-2.5-flash` (thinking off), Groq `openai/gpt-oss-120b` then `openai/gpt-oss-20b` (low reasoning effort, reasoning not returned). Their list prices are in `lib/ai/cost-guard.ts` (checked 28 Dec 2026). Re-check prices and model status before each release and against real invoices.
- Budget reservations are released when a provider refuses an attempt before doing any work (HTTP 400/401/403/404/413/422/429), settled to measured usage when the provider reports it, and kept for anything ambiguous (timeouts, 5xx, missing usage).
