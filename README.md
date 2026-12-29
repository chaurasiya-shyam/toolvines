# ToolVines

ToolVines is a Next.js 16 application for browser-based tools across image, PDF, document, AI, calculator, developer, and utility workflows.

## Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS v4
- ESLint
- Vercel Analytics
- Vercel Speed Insights

## Runtime Requirements

- Node.js 22.13.0 or higher (Node 22 LTS recommended)
- pnpm 9+

## Local Development

```bash
pnpm install
pnpm dev
```

App runs at:

- http://localhost:3000

## Scripts

```bash
pnpm dev        # start local dev server with webpack
pnpm dev:turbo  # start local dev server with turbopack
pnpm typecheck  # run TypeScript checks
pnpm lint       # run ESLint with zero warnings allowed
pnpm build      # create production build
pnpm start      # start production server
pnpm check      # typecheck + lint + build
pnpm quality    # unified quality gate: typecheck + lint + build + unit tests + E2E tests
pnpm validate-tools          # validate tool catalog, manifests, routes, and renderers
pnpm audit-tools             # print tool inventory and structural health
pnpm audit-seo               # print SEO quality findings and scorecard
pnpm smoke-routes            # run route metadata/static-param smoke checks
pnpm seo-render-smoke        # validate rendered HTML SEO output
pnpm audit-recommendation-ctr -- path/to/events.json  # recommendation CTR by section/rank
```

## CI/CD Setup

Configured workflow:

- .github/workflows/pipeline.yml

Behavior:

1. CI (`pipeline.yml`) runs on pull requests to `main` and `dev`: typecheck, lint, validators, unit tests, audits, build, rendered SEO smoke and Playwright E2E.
2. A push to `main` runs `.github/workflows/deploy-aws.yml`: a `verify` job (typecheck, lint, validators, unit tests) gates the AWS deploy (CDK stacks, S3 static export, CloudFront invalidation, IndexNow).
3. Production runs on AWS (S3 + CloudFront + Lambda in ap-south-1), not Vercel.

## Required Environment Variables

### Core Application

Production application:

- NEXT_PUBLIC_APP_URL=https://toolvines.com
- APP_URL=https://toolvines.com

Preview application for stable dev domain:

- NEXT_PUBLIC_APP_URL=https://dev.toolvines.com
- APP_URL=https://dev.toolvines.com

### AI Services (Required for AI Tools)

For AI-powered tools to work, you need at least one of:

- GEMINI_API_KEY=your_gemini_api_key
- GROQ_API_KEY=your_groq_api_key

See [AI Setup Guide](./docs/AI_SETUP_GUIDE.md) for detailed instructions.

### Redis Cache (Optional but Recommended)

- UPSTASH_REDIS_REST_URL=your_redis_url
- UPSTASH_REDIS_REST_TOKEN=your_redis_token

### Optional Services

- Leave NEXT_PUBLIC_APP_URL and APP_URL unset for Preview so the app falls back to Vercel branch/deployment URLs.

Branch behavior:

- The stable preview domain is used only when the Vercel git branch is dev.
- Any other preview branch falls back to its own Vercel preview URL automatically.

GitHub Actions secrets:

- No Vercel deployment secrets are required for the current workflow.

Optional legacy/manual deploy secrets:

- VERCEL_TOKEN
- VERCEL_ORG_ID
- VERCEL_PROJECT_ID

## Final Production Checklist

### Infrastructure

- Domain purchased
- GitHub repo created
- Code pushed to main
- Vercel project created
- Vercel environment variables configured
- First deployment successful
- Domain connected in Vercel
- SSL active on final domain

### Monitoring

- Analytics enabled in production
- Speed Insights enabled in production

### SEO

- Metadata present on home, tools, categories, and tool detail pages
- robots.txt available at /robots.txt
- sitemap.xml available at /sitemap.xml
- favicon visible in browser tab
- manifest available at /manifest.webmanifest
- canonical URLs resolve correctly
- structured data visible in page source

### Verification

- Desktop tested
- Mobile tested
- Lighthouse checked

## Exact Verification Steps

### 1. Local Quality Gate

Run:

```bash
pnpm install --frozen-lockfile
pnpm quality
```

Expected result:

- typecheck passes
- lint passes with zero warnings
- production build passes

### 2. Production Environment Verification

Confirm in Vercel Project Settings:

- NEXT_PUBLIC_APP_URL is set to https://toolvines.com
- APP_URL is set to https://toolvines.com
- Production branch is main
- automatic deployments are enabled for main
- connected custom domain is marked valid

Confirm in Vercel Preview settings if using a stable dev domain:

- NEXT_PUBLIC_APP_URL is set to https://dev.toolvines.com
- APP_URL is set to https://dev.toolvines.com
- dev.toolvines.com is assigned to the dev branch
- other preview branches continue using their Vercel-generated preview URLs

### 3. Route and SEO Verification

Open these in production and verify HTTP 200:

- /
- /tools
- /categories
- /routes
- /robots.txt
- /sitemap.xml
- /manifest.webmanifest
- /tools/image-compressor
- /image-to/100kb
- /compress-jpg-to-50kb
- /resize-passport-photo

Check these behaviors:

- /tools?query=image shows filtered tools immediately on load
- /tools?category=image-tools shows image tools selected on load
- unavailable tools show Coming Soon and do not open
- intent landing pages open with prefilled tool settings

### 4. Metadata and Structured Data Verification

Inspect page source or browser devtools and verify:

- title is correct per page
- canonical link is correct
- Open Graph metadata is present
- favicon.ico is used as favicon
- Organization JSON-LD is present
- WebSite JSON-LD is present

### 5. Monitoring Verification

After production traffic reaches the site, confirm in Vercel:

- Analytics dashboard receives events
- Speed Insights dashboard receives page performance data

### 6. Manual UX Verification

Desktop:

- navbar, dropdowns, command palette, and buttons show correct pointer behavior
- available tools open correctly
- Coming Soon tools remain disabled

Mobile:

- navigation drawer works
- tool interface appears without excessive scrolling
- quick presets and results layout remain readable

### 7. Lighthouse Verification

Run Lighthouse on:

- home page
- tools listing page
- one tool detail page
- one high-intent SEO page

Check for:

- no broken assets
- no blocked indexable pages
- acceptable performance and accessibility

## Known Release Notes

- AI tool pages currently exist in the dataset but are marked Coming Soon and are blocked from opening.
- Default local development uses webpack because it is more stable than Turbopack during heavy route and asset changes.

## License

Internal project for ToolVines platform.

## Experimental integrations (release candidates)

- [Form Assistant](integrations/form-assistant/README.md): user-reviewed, local-first desktop extension. No autonomous form submission.
- [ChatGPT Image Studio](integrations/chatgpt/README.md): separate MCP service and local-only ordinary-image widget; no public listing or deployment yet.
- [Integration architecture, test and release gates](docs/TOOLVINES_INTEGRATIONS.md).

These share the strict raster preparation engine with the existing image compression and resizing tools. The website and integration builds have separate output locations.
