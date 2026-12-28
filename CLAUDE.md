# ToolVines Developer & Agent Guidelines

## 1. Next.js Architecture & Edge Routing (CRITICAL)

### `proxy.ts` vs `middleware.ts`
- **Rule**: Next.js 16+ uses `./proxy.ts` for edge middleware and subdomain routing.
- **NEVER CREATE `middleware.ts`**: If both `./middleware.ts` and `./proxy.ts` exist, the Next.js production build (`next build`) will immediately fail with:
  ```
  Error: Both middleware file "./middleware.ts" and proxy file "./proxy.ts" are detected. Please use "./proxy.ts" only.
  ```
- All request preprocessing, subdomain detection (`pdf.toolvines.com`, `image.toolvines.com`, etc.), redirects, and security headers must be defined in [proxy.ts](file:///d:/NeelStack/toolvines/proxy.ts).

---

## 2. Node.js & Runtime Versions

- **Target Node Version**: Node.js **22 LTS** (`>=22.13.0`).
- Both [.nvmrc](file:///d:/NeelStack/toolvines/.nvmrc) and [.node-version](file:///d:/NeelStack/toolvines/.node-version) are pinned to `22` to ensure consistent builds across Vercel, GitHub Actions CI, and local development.
- Package manager: `pnpm` (v9). Always run `pnpm install` with lockfile integrity (`pnpm install --frozen-lockfile` in CI).

---

## 3. SEO, Search Engines & IndexNow

- **IndexNow verification token**: use the existing configured value from the deployment setup; never paste it into documentation or logs.
- **Hosted Verification File**: preserve the existing public verification filename and its content; verify it against the configured value before indexing.
- **Bing Webmaster Verification**: Configured in `app/layout.tsx` via `msvalidate.01` meta tag and the hosted root text file.
- **IndexNow Submission**:
  - Test run: `pnpm indexnow:dry`
  - Live submission: `pnpm indexnow`
  - Subdomain / multi-host submission: `pnpm indexnow:all`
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
pnpm build           # Next.js production build must compile and prerender cleanly
```

---

## 5. Security & Privacy Rules

- **Privacy Claims**: Only tools marked with `dataHandling: 'local'` may display the 100% in-browser offline guarantee. AI tools and network-fetching tools must honestly reflect their server-side or 3rd-party data handling.
- **CORS & Quota Protection**: AI endpoints (`/api/ai/process`) must check origin/referer headers and block unauthorized external embedding to prevent API quota theft.
- **Secrets**: Never commit live API keys. Always use Vercel environment variables.
