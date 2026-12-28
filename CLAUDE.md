# ToolVines Developer & Agent Guidelines

## 1. Next.js Architecture & Edge Routing (CRITICAL)

### `proxy.ts` vs `middleware.ts`
- **Rule**: Next.js 16+ uses `./proxy.ts` for edge middleware and subdomain routing.
- **NEVER CREATE `middleware.ts`**: If both `./middleware.ts` and `./proxy.ts` exist, the Next.js production build (`next build`) will immediately fail with:
  ```
  Error: Both middleware file "./middleware.ts" and proxy file "./proxy.ts" are detected. Please use "./proxy.ts" only.
  ```
- All request preprocessing, subdomain detection (`pdf.toolvines.com`, `image.toolvines.com`, etc.), redirects, and security headers must be defined in [proxy.ts](proxy.ts).

---

## 2. Node.js & Runtime Versions

- **Target Node Version**: Node.js **22 LTS** (`>=22.13.0`).
- Both [.nvmrc](.nvmrc) and [.node-version](.node-version) are pinned to `22` to ensure consistent builds across GitHub Actions CI, the AWS deploy and local development.
- Package manager: `pnpm` (v9). Always run `pnpm install` with lockfile integrity (`pnpm install --frozen-lockfile` in CI).

---

## 3. SEO, Search Engines & IndexNow

- **IndexNow verification token**: use the existing configured value from the deployment setup; never paste it into documentation or logs.
- **Hosted Verification File**: preserve the existing public verification filename and its content; verify it against the configured value before indexing.
- **Bing Webmaster Verification**: Configured in `app/layout.tsx` via `msvalidate.01` meta tag and the hosted root text file.
- **IndexNow Submission**:
  - Test run: `pnpm indexnow:dry`
  - Live submission: `pnpm indexnow`
  - Both hosts (apex and www), as the deploy does: `pnpm indexnow --both-hosts`
- **404 Handling & Smoke Routes Contract**:
  - In `generateMetadata()`, return `buildNotFoundMetadata('Tool Not Found', ...)` for missing tools or categories. This returns `<title>Tool Not Found</title>` and `robots: { index: false, follow: false }`, ensuring metadata inspection and `pnpm smoke-routes` pass without throwing unhandled exceptions.
  - In the page component (`export default async function ...`), invoke `notFound()` so Next.js renders `app/not-found.tsx` and emits an HTTP 404 response.

---

## 4. Pre-Commit Quality Verification Checklist

Always run and verify these checks before committing:

```bash
pnpm typecheck       # Must pass with 0 TypeScript errors
pnpm lint            # Must pass with 0 warnings (--max-warnings=0)
pnpm validate-tools  # Validates all tools, categories, manifests, and renderers
pnpm validate-seo    # Validates SEO metadata, title lengths, descriptions
pnpm audit-tools     # Audits tool health, manifests, renderers
pnpm audit-seo       # Audits sitemaps, robots.txt, and canonical coverage (100/100)
pnpm smoke-routes    # Verifies route metadata and static params
pnpm build           # Next.js production build must compile and prerender cleanly
```

---

## 5. Security & Privacy Rules

- **Privacy Claims**: Only tools marked with `dataHandling: 'local'` may display the 100% in-browser offline guarantee. AI tools and network-fetching tools must honestly reflect their server-side or 3rd-party data handling.
- **CORS & Quota Protection**: AI endpoints (`/api/ai/process`) must check origin/referer headers and block unauthorized external embedding to prevent API quota theft.
- **Secrets**: Never commit live API keys. Production secrets live in AWS SSM Parameter Store (`/toolvines/prod/*`) and reach the Lambda through `scripts/deploy-aws.mjs`; Vercel environment variables only for preview builds.

---

## 6. Production deploy (AWS)

- Production is a static export on S3 behind CloudFront, plus a Hono API on Lambda (`infra/`, `scripts/deploy-aws.mjs`). Vercel is not the production host.
- `.github/workflows/deploy-aws.yml` runs on every push to `main`; its `verify` job (typecheck, lint, validators, unit tests) must pass before the `deploy` job starts. Never push to `main` directly; merge a reviewed PR from `dev`.
- Edge redirects and subdomain routing live in `infra/edge/viewer-request.js` and the KVS map from `scripts/generate-edge-maps.ts`. `proxy.ts` and `next.config.mjs` `redirects()` only apply to `next dev` / Vercel previews, so mirror any new redirect in both places.
- Old `_next/static` chunks are kept for 30 days after a deploy so cached pages keep working; do not add `--delete` to that sync.

