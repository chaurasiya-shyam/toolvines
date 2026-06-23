# AI Developer Guide

This handbook is extracted from repository code and scripts. It documents the real architecture and the exact integration workflow for adding tools and categories safely.

Scope inspected:
- app/**
- components/**
- lib/**
- public/**
- scripts/**
- package.json
- next.config.mjs
- .github/workflows/pipeline.yml

Not present in repo:
- middleware.*
- vercel.json

## 1) Architecture Overview

ToolVines is a catalog-driven Next.js App Router application:
- Tool and category metadata is defined in catalog modules.
- Canonical tool route is /tools/:id.
- Top-level /:toolId route permanently redirects to canonical routes.
- Renderer selection is id-based through typed family registries aggregated in one map.
- Tool manifests provide optional presets, assistant UI config, and schema overrides.
- Metadata and JSON-LD are built through centralized SEO builders.
- Validation and audit scripts enforce consistency in ids, routes, metadata, manifests, renderers, and SEO quality.

Primary source files:
- lib/catalog/data.ts
- lib/catalog/types.ts
- lib/catalog/helpers.ts
- lib/catalog/availability.ts
- lib/catalog/manifests/registry.ts
- components/tools/registry.tsx
- components/tool-interface.tsx
- app/tools/[id]/page.tsx
- app/[toolId]/page.tsx
- lib/seo/metadata.ts
- lib/seo/schema.ts

## 2) Directory Map

### Application routes
- app/layout.tsx: global metadata + global JSON-LD + navbar/footer wrapper.
- app/page.tsx: home listing and hero sections.
- app/tools/page.tsx: searchable tools listing.
- app/tools/[id]/page.tsx: canonical tool page.
- app/[toolId]/page.tsx: legacy top-level permanent redirect.
- app/categories/page.tsx: category listing.
- app/categories/[id]/page.tsx: category hub + schema + featured/related sections.
- app/image-to/[target]/page.tsx: dynamic image-target intent route.
- app/compress-*/page.tsx, app/resize-*/page.tsx, app/temperature-converter/page.tsx: dedicated landing routes.
- app/sitemap.ts: sitemap generation (includes dynamic blog articles).
- app/robots.ts: robots generation.
- app/manifest.ts: web app manifest.
- app/blog/page.tsx: blog posts list page.
- app/blog/[slug]/page.tsx: dynamic blog post details page (uses Next.js 15 async params).


### Catalog and manifests
- lib/catalog/types.ts: Tool, Category, ToolManifest contracts.
- lib/catalog/data.ts: categories/tools arrays + shared FAQ/home data.
- lib/catalog/tools/*.ts: tool metadata split by family.
- lib/catalog/schemas.ts: zod validation for catalog and manifest structures.
- lib/catalog/category-seo.ts: category SEO content, FAQ, featured tools, related categories.
- lib/catalog/manifests/*.manifest.ts: per-tool manifest files.
- lib/catalog/manifests/registry.ts: manifest imports/registration/default merge.

### Rendering and page composition
- components/tools/registry.tsx: aggregated renderer map.
- components/tools/*/registry.tsx: family renderer maps (dynamic imports).
- components/tool-interface.tsx: renderer lookup by tool.id.
- components/tool-page-view.tsx: server shell with schema + sections.
- components/tool-page-interactive.tsx: client island for tool interaction, presets, assistant.
- components/tool-page-sections.tsx: hero, FAQ, how-to, recommendation links, about.

### SEO and routes helpers
- lib/seo/metadata.ts: metadata builders and canonical/open graph helpers.
- lib/seo/schema.ts: FAQ, SoftwareApplication, HowTo, CollectionPage schema builders.
- lib/seo-routes.ts: canonical tool/category/popular intent route generators.
- lib/intent-pages/framework.ts: intent template validation + resolve helpers.
- lib/intent-pages/templates.ts: curated intent templates.
- lib/blog-posts.ts: central blog posts datastore and helpers.

### Validation, audits, and automation
- scripts/validate-tools.ts
- scripts/audit-tools.ts
- scripts/audit-seo.ts
- scripts/audit-recommendation-ctr.ts
- scripts/smoke-routes.ts
- scripts/seo-render-smoke.ts
- scripts/create-tool.ts

### Build/deploy
- package.json: command entry points.
- next.config.mjs: redirects and runtime config.
- .github/workflows/pipeline.yml: CI quality + deploy job.

## 3) Data Flow Diagram

```mermaid
flowchart TD
  A[lib/catalog/tools/*.ts] --> B[lib/catalog/data.ts tools[]]
  C[lib/catalog/manifests/*.manifest.ts] --> D[lib/catalog/manifests/registry.ts]
  E[components/tools/*/registry.tsx] --> F[components/tools/registry.tsx]

  B --> G[app/tools/[id]/page.tsx]
  G --> H[components/tool-page-view.tsx]
  D --> H
  H --> I[components/tool-page-interactive.tsx]
  I --> J[components/tool-interface.tsx]
  F --> J

  B --> K[lib/seo-routes.ts]
  K --> L[app/sitemap.ts]
  M[lib/catalog/category-seo.ts] --> N[app/categories/[id]/page.tsx]
  O[lib/seo/metadata.ts] --> G
  O --> N
  P[lib/seo/schema.ts] --> H
  P --> N

  Q[scripts/validate-tools.ts] --> B
  Q --> D
  Q --> F
  Q --> K
  R[scripts/audit-tools.ts] --> B
  R --> D
  R --> F
  S[scripts/audit-seo.ts] --> B
  S --> M
  S --> T[lib/intent-pages/templates.ts]
```

## 4) Tool Addition Checklist (Actual Integration Workflow)

This is the required sequence for a new tool id.

1. Add tool metadata in the correct family file under lib/catalog/tools/*.ts.
2. Ensure categoryId references an existing category in lib/catalog/data.ts.
3. Ensure category label matches the category name exactly (validate-tools enforces this).
4. Create renderer component under the matching family directory in components/tools/*.
5. Register renderer in the family registry file components/tools/<family>/registry.tsx.
6. Create manifest file in lib/catalog/manifests/<tool-id>.manifest.ts.
7. Import and add manifest to manifests array in lib/catalog/manifests/registry.ts.
8. Define valid/invalid test interaction presets for the tool in test-utils/tool-interaction-configs.ts to ensure workflow & coverage validation.
9. If needed, add per-tool faq/howToSteps in metadata object (lib/catalog/tools/*.ts).
10. If needed, tune manifest schema (applicationCategory, price, faqCount, etc.).
11. Run all required commands before merge.

Minimum files for new tool (manual path):
- lib/catalog/tools/<family-file>.ts
- components/tools/<family>/<Component>.tsx
- components/tools/<family>/registry.tsx
- lib/catalog/manifests/<tool-id>.manifest.ts
- lib/catalog/manifests/registry.ts
- test-utils/tool-interaction-configs.ts (preset definitions)

Family to renderer folder mapping:
- pdf -> components/tools/pdf/
- image -> components/tools/image/
- document -> components/tools/document/
- ai -> components/tools/ai/
- calculator -> components/tools/calculators/
- utility -> components/tools/utilities/
- developer -> components/tools/developer/

Optional scaffold command:
- npm run create-tool -- --id=<kebab-id> --name="<Name>" --family=<pdf|image|document|ai|calculator|utility|developer>

Developer tool note:
- Use family developer, categoryId developer-tools, and category label Developer Tools.

Notes from scripts/create-tool.ts behavior:
- Creates component + manifest + checklist file.
- Appends tool entry to family metadata file.
- Registers manifest in manifest registry.
- Registers renderer in family registry.
- Registers placeholder entry in test-utils/tool-interaction-configs.ts.
- Sets available: false by default in generated tool metadata.

## 5) New Category Checklist (Actual Workflow)

When adding a new category id:

1. Add category object to categories array in lib/catalog/data.ts.
2. Add category SEO content in lib/catalog/category-seo.ts.
3. Ensure relatedCategoryIds in category SEO only reference real category ids.
4. Ensure featuredToolIds only reference existing tools and tools in that category.
5. Add/update tools that should belong to this category in lib/catalog/tools/*.ts.
6. Optionally add visual badge style in components/tool-card.tsx categoryStyles.

Affected listings and routes:
- app/categories/page.tsx (reads categories array)
- app/categories/[id]/page.tsx generateStaticParams and rendering
- app/page.tsx quick category links (home card list uses categories.slice(0, 6))
- app/tools/page.tsx category filter buttons
- app/sitemap.ts includes category routes from lib/seo-routes.ts

Important limitation from current code:
- Tool family enum is fixed in lib/catalog/types.ts and validated in scripts/validate-tools.ts.
- Adding a category does not require adding a new family.
- Adding a new family requires additional code changes beyond category creation.

## 6) SEO Checklist (Actual System)

### Metadata generation
- Shared builders: lib/seo/metadata.ts
  - buildToolMetadata
  - buildCategoryMetadata
  - buildListingMetadata
  - buildIntentRouteMetadata
  - buildNotFoundMetadata
- Canonical route metadata:
  - app/tools/[id]/page.tsx
  - app/categories/[id]/page.tsx
  - app/image-to/[target]/page.tsx

### Schema generation
- Shared builders in lib/seo/schema.ts:
  - FAQPage
  - SoftwareApplication
  - HowTo
  - CollectionPage
- Tool page schema injection: components/tool-page-view.tsx
- Category page schema injection: app/categories/[id]/page.tsx

### Canonicals
- Tool canonical: /tools/:id (lib/seo/metadata.ts + app/tools/[id]/page.tsx)
- Category canonical: /categories/:id
- Intent page canonical:
  - Dynamic image target route uses self-canonical /image-to/:target
  - Intent templates in lib/intent-pages/templates.ts resolve canonical to /tools/:canonicalToolId via lib/intent-pages/framework.ts
- Dedicated static landing routes (compress/resize) define explicit metadata in each page file.

### Sitemap
- app/sitemap.ts builds route set from:
  - static route list
  - getCategoryRoutes()
  - getCanonicalToolRoutes()
  - getPopularIntentRoutes()

### Robots
- app/robots.ts allows all, disallows /api/, and points sitemap to /sitemap.xml.

### Redirects
- next.config.mjs defines permanent redirects:
  - /image-to-:target -> /image-to/:target
  - /compress-image-to-:target -> /image-to/:target
- app/[toolId]/page.tsx does permanentRedirect to /tools/:id for accessible tools.

## 7) Validation Checklist

Run before merge:
- npm run validate-tools
- npm run audit-tools
- npm run audit-seo
- npm run smoke-routes
- npm run seo-render-smoke
- npm run lint
- npm run typecheck
- npm run build

## 8) Audit Checklist

### validate-tools
Command: npm run validate-tools

Purpose:
- Strict correctness gate for tool architecture and SEO consistency.

Inspects:
- lib/catalog/data.ts tools/categories
- lib/catalog/category-seo.ts
- lib/catalog/manifests/registry.ts
- components/tools/registry.tsx
- lib/seo-routes.ts
- lib/seo/metadata.ts outputs
- lib/intent-pages/templates.ts

Detects failures such as:
- duplicate tool ids
- invalid category ids or category label mismatch
- invalid family
- missing/short metadata fields
- invalid rating/reviews
- invalid SEO title/description lengths
- missing manifest or renderer
- orphan manifest or renderer
- duplicate registrations
- category SEO integrity issues
- invalid intent canonical references
- duplicate generated routes

When to run:
- every PR touching tools/categories/manifests/renderers/routes/SEO.

### audit-tools
Command: npm run audit-tools

Purpose:
- Health summary for inventory and registration consistency.

Inspects:
- tools/categories/manifests/renderers sets.

Reports:
- missing/orphan manifests or renderers
- invalid metadata/category refs
- counts for available/hidden/beta/premium

When to run:
- after bulk tool additions, before release.

### audit-seo
Command: npm run audit-seo

Purpose:
- SEO quality and completeness checks + scorecard.

Inspects:
- tool titles/descriptions/keywords
- duplicates in tool titles/descriptions
- category SEO content and FAQ presence/length quality
- intent template title/description lengths

Outputs:
- Overall/Tool/Category/Intent scores (0-100)
- actionable issue list when present

When to run:
- whenever metadata, category SEO, or intent pages change.

### audit-recommendation-ctr
Command: npm run audit-recommendation-ctr -- <events-file>

Purpose:
- Analyze recommendation click-through by section and rank from event exports.

Inspects:
- event payload file
- current recommendation generation from lib/catalog/helpers.ts

Outputs:
- total impressions/clicks
- attributable vs unattributed clicks
- CTR by section and section-rank

When to run:
- after recommendation algorithm changes or analytics reviews.

### smoke-routes
Command: npm run smoke-routes

Purpose:
- Fast route metadata/static params consistency gate.

Inspects:
- generateMetadata and generateStaticParams from:
  - app/tools/[id]/page.tsx
  - app/[toolId]/page.tsx
  - app/categories/[id]/page.tsx
  - app/image-to/[target]/page.tsx

Detects:
- canonical mismatch
- not-found metadata behavior mismatch
- static params count mismatch vs accessible catalog entries

When to run:
- after routing/metadata/static param changes.

### seo-render-smoke
Command: npm run seo-render-smoke

Purpose:
- Rendered HTML integration check against a live production server process.

Inspects:
- tool/category/intent pages and invalid pages through HTTP fetch
- canonical tag
- title presence
- JSON-LD schema presence
- not-found/noindex behavior
- recommendation section link bounds

When to run:
- before merge for SEO-sensitive changes.

### lint
Command: npm run lint

Purpose:
- ESLint gate with max warnings 0.

Inspects:
- repository source files via eslint configuration.

When to run:
- always before merge.

### typecheck
Command: npm run typecheck

Purpose:
- TypeScript compile-time safety (noEmit).

Inspects:
- full TypeScript project.

When to run:
- always before merge.

### build
Command: npm run build

Purpose:
- production build correctness gate.

Inspects:
- app router route generation, metadata/build paths, page compilation.

When to run:
- always before merge.

## 9) Release Checklist

1. npm ci
2. npm run typecheck
3. npm run lint
4. npm run validate-tools
5. npm run audit-tools
6. npm run audit-seo
7. npm run smoke-routes
8. npm run build
9. npm run seo-render-smoke
10. Verify CI workflow quality job passes in .github/workflows/pipeline.yml
11. For push on main/dev, verify deploy job prerequisites (Vercel secrets present)

## 10) Definition of Done (Code-Based)

A new tool is done when all conditions are true:
1. Tool metadata exists in family catalog and passes zod + validate-tools checks.
2. Tool renderer is registered and reachable by tool.id through family registry -> aggregated registry -> ToolInterface.
3. Tool manifest exists and is registered in manifest registry.
4. /tools/:id resolves via static params and renders ToolPageView for accessible tools.
5. Canonical metadata for /tools/:id is correct.
6. Validation/audit/smoke/lint/typecheck/build commands all pass.

A new category is done when all conditions are true:
1. Category exists in categories array.
2. Category SEO content exists and passes validation rules.
3. Related/featured ids in category SEO are valid.
4. Category page route /categories/:id resolves from static params.
5. Tool metadata uses the category id and matching category label.
6. Full checks pass.

## 11) Common Failure Modes and Fixes

1. Metadata added but renderer missing
- Symptom: validate-tools reports missing-renderer.
- Fix: add renderer component and register in family registry file.

2. Renderer added but manifest missing
- Symptom: validate-tools reports missing-manifest.
- Fix: create manifest and register in lib/catalog/manifests/registry.ts.

3. Manifest file created but not registered
- Symptom: missing-manifest persists.
- Fix: import manifest and append to manifests array in registry.ts.

4. Mismatched ids across metadata/renderer/manifest
- Symptom: missing or orphan manifest/renderer issues.
- Fix: use one exact tool id string across all three layers.

5. Category label mismatch
- Symptom: invalid-category-label in validate-tools.
- Fix: tool.category must equal categories[].name for tool.categoryId.

6. Invalid category SEO references
- Symptom: invalid-category-seo in validate-tools.
- Fix: ensure relatedCategoryIds and featuredToolIds are valid and in-category.

7. Missing category SEO entry
- Symptom: missing-category-seo in validate-tools/audit-seo.
- Fix: add category key to lib/catalog/category-seo.ts.

8. Canonical metadata mismatch
- Symptom: invalid-seo-metadata or smoke-routes failure.
- Fix: use metadata builders and correct canonical path values.

9. Hidden/unavailable tool unexpectedly missing from routes
- Cause: available === false or hidden === true excludes static params and canonical route generation.
- Fix: set flags intentionally and confirm accessibility policy in lib/catalog/availability.ts.

10. Dedicated route collisions
- Symptom: duplicate-route from validate-tools.
- Fix: avoid duplicating route strings in seo-routes or generated route sets.

## 12) Example Walkthrough: Adding a New Tool

Example target: pdf-watermark-remover (family pdf).

1. Add tool metadata in lib/catalog/tools/pdf-tools.ts with id pdf-watermark-remover.
2. Create component components/tools/pdf/PdfWatermarkRemover.tsx.
3. Register renderer in components/tools/pdf/registry.tsx:
   - dynamic import constant
   - map key 'pdf-watermark-remover' to component
4. Create manifest lib/catalog/manifests/pdf-watermark-remover.manifest.ts.
5. Register manifest import and add to manifests array in lib/catalog/manifests/registry.ts.
6. If this tool should be highlighted on category hub, update lib/catalog/category-seo.ts featuredToolIds for pdf-tools.
7. Run all required commands.
8. Verify /tools/pdf-watermark-remover page metadata, schema, and interface rendering.

## 13) Example Walkthrough: Adding a New Category

Example target: finance-tools.

1. Add category object in lib/catalog/data.ts:
   - id: finance-tools
   - name/icon/description
2. Add finance-tools entry in lib/catalog/category-seo.ts with intro, seoDescription, faq, relatedCategoryIds, featuredToolIds.
3. Add or update tool metadata entries in family files to use categoryId finance-tools and category label exactly matching category name.
4. Optional UI polish: add badge style for finance-tools in components/tool-card.tsx categoryStyles.
5. Run required commands.
6. Verify:
   - /categories/finance-tools
   - category listing page
   - tools filters include new category
   - sitemap contains /categories/finance-tools

## 14) Required Commands Before Merge

Run in this order for full safety:

1. npm run typecheck
2. npm run lint
3. npm run validate-tools
4. npm run audit-tools
5. npm run audit-seo
6. npm run smoke-routes
7. npm run build
8. npm run seo-render-smoke

Optional (analytics quality):
9. npm run audit-recommendation-ctr -- <events-file>

## 15) Deployment Architecture

CI/CD source: .github/workflows/pipeline.yml

Quality job (pull_request + push):
- npm ci
- typecheck
- lint
- validate-tools
- audit-tools
- audit-seo
- smoke-routes
- build
- seo-render-smoke

Deployment source:
- Vercel Git Integration

Current workflow role:
- GitHub Actions runs quality checks on pull_request to main/dev
- Vercel deploys main to production
- Vercel deploys dev to preview

Current secret requirement:
- No Vercel deployment secrets are required by the active GitHub Actions workflow

Preview domain option:
- If using a stable preview branch domain like dev.toolvines.com, set Preview env vars NEXT_PUBLIC_APP_URL and APP_URL to that domain in Vercel.
- The application will only use that stable preview domain when VERCEL_GIT_COMMIT_REF is dev.
- Other preview branches fall back to VERCEL_BRANCH_URL or VERCEL_URL.

## 16) Build Architecture

- Framework: Next.js 16 App Router.
- Config file: next.config.mjs.
- Runtime redirects: next.config.mjs redirects().
- No middleware configured.
- No vercel.json in repository.

## 17) Public Assets Used by Metadata

From public/:
- og-image.png
- favicon.ico
- icon-192.png
- icon-512.png
- icon.svg
- apple-touch-icon.png
- logo.png

These assets are referenced by app/layout.tsx, app/manifest.ts, and metadata builders.

## 18) Testing Architecture and Guidelines

To ensure the repository scales efficiently to 100-500 tools without duplicate code, we use a **hybrid testing architecture**:

### 1) Centralized UI Contract Testing
Every tool has a dedicated `[ToolName].test.tsx` file that automatically runs common integration contract checks using a centralized configs map:
```typescript
import { defineToolTests } from '@/test-utils/tool-test-factory';
import MyTool from './MyTool';

defineToolTests({
  Component: MyTool,
  toolId: 'my-tool',
});
```

These contract tests automatically cover:
- Successful rendering/mounting.
- Accessibility compliance (checking that buttons have labels/text content).
- Basic workflows (filling inputs, clicking actions, and validating outputs).
- Copy-to-clipboard functionality.
- File drop and drag-and-drop operations for image and PDF tools.

### 2) Writing Interaction Config Presets
To make the contract test run your tool's basic workflow, you must register a preset in [tool-interaction-configs.ts](file:///d:/poc/TVREPO/test-utils/tool-interaction-configs.ts):
```typescript
  'my-tool': {
    validPresets: [
      {
        inputs: [
          { selector: 'input[placeholder="Height"]', value: '175' },
          { label: 'Weight', value: '70' }
        ],
        actionButtonText: 'Calculate',
        expectedOutput: '22.9',
      }
    ],
    invalidPresets: [
      {
        inputs: [
          { label: 'Weight', value: '-10' }
        ],
        actionButtonText: 'Calculate',
        expectedOutput: 'must be positive',
      }
    ],
  }
```
*Tip: Use selectors like `[data-testid="mock-monaco-editor"]` for code editors, or simple substrings of `<label>` texts.*

### 3) Writing Custom Specialized Tests
If your tool has complex logical computations, canvas operations, or custom state machines, add custom unit tests in the dedicated `.test.tsx` file *below* the contract runner call:
```typescript
import { describe, test, expect } from 'vitest';
import { calculateMyLogic } from '@/lib/my-tool-helper';

// 1. Run basic contract checks
defineToolTests({ Component: MyTool, toolId: 'my-tool' });

// 2. Add custom business logic unit tests
describe('MyTool Specialized Calculations', () => {
  test('correctly handles zero bounds', () => {
    expect(calculateMyLogic(0)).toBe(0);
  });
});
```
*AIs and developers MUST always configure presets in `tool-interaction-configs.ts` and add specialized tests for edge cases, range boundaries, and empty values.*

## 19) Pre-PR Quality Verification Checklist

Before finalizing any tool development or visual enhancements, the AI developer or human contributor must verify that the following checklist passes successfully:

1. **Local Setup & Dependency Sync**: Run `npm install` to ensure lockfiles are aligned.
2. **Unified Quality Gate**: Run the quality gate to execute linting, typechecks, Vitest unit tests, Playwright E2E browser tests, and production build checks in sequence:
   ```bash
   npm run quality
   ```
3. **TypeScript Compilation**: Ensure `npm run type-check` passes with 0 errors.
4. **Strict ESLint Verification**: Ensure `npm run lint` compiles with zero warnings or errors (`--max-warnings=0` is enforced).
5. **Code Coverage Compliance**: Ensure statement coverage is >= 90% and branch coverage is >= 85% by running:
   ```bash
   npm run test:coverage
   ```
6. **E2E Browser Validation**: Ensure 100% test pass rates across **Chromium, Firefox, and WebKit** by running:
   ```bash
   npm run test:e2e
   ```
7. **Production Build Compilation**: Run `npm run build` to ensure the final Turbopack optimization step succeeds without bundle errors.
8. **Git Cleanliness**: Run `git status` and verify that generated folders (like `coverage/` or `test-results/`) are excluded via `.gitignore` and not tracked in the git tree.

## 20) Coding Standards & ESLint Cleanliness Best Practices

To ensure ToolVines release pipeline checks pass cleanly (with `--max-warnings=0`), follow these strict guidelines when developing components:

### 1) React State & Render Hook Optimizations
* **Avoid Sync `setState` inside `useEffect` callbacks**: Calling state setter functions synchronously within the body of a `useEffect` triggers cascading React renders which is blocked by our custom rules (`react-hooks/set-state-in-effect`).
  * **Incorrect**:
    ```typescript
    useEffect(() => {
      setIsMounted(true);
      fetchLocalHistory();
    }, []);
    ```
  * **Correct (via Timeout)**:
    ```typescript
    useEffect(() => {
      const timer = setTimeout(() => {
        setIsMounted(true);
        fetchLocalHistory();
      }, 0);
      return () => clearTimeout(timer);
    }, []);
    ```
  * **Correct (via useMemo/Derived State)**: If a state value is derived directly from other inputs, compute it dynamically via `useMemo` instead of storing it in react state and updating it in a `useEffect` hook.

### 2) Lucide Icon Element Name Collisions
* **Avoid Name Collisions for Icons**: Importing icon names like `Image` from `lucide-react` triggers standard JSX accessibility checks (like `jsx-a11y/alt-text`) because the linter assumes `<Image />` is a Next.js or React custom image element requiring an `alt` prop.
  * **Fix**: Alias the icon to `ImageIcon` during import:
    ```typescript
    import { Image as ImageIcon } from 'lucide-react';
    ```

### 3) Image Rendering inside Client Tools
* **Use Standard HTML `<img>` elements for client-side processing**: For pixel extractions, image rotators, converters, exif readers, or background removals, Next.js optimized `<Image />` components are inappropriate as they require server optimization of static assets. ESLint is configured to allow `<img>` tags for this workspace (`@next/next/no-img-element: off`).


## 21) Phased Quality Standards & Common Failure Fixes

To maintain a 100% green pipeline and certify all components as launch-ready:

### 1) Accessibility Standards (WCAG 2.2 Compliance)
* **SVG Alternatives (`svg-img-alt`)**: Interactive SVGs generated programmatically or via templates (like `QRCodeSVG`) must provide a `<title>` tag inside the SVG and have an `aria-label` or `aria-describedby` attribute to make them accessible to screen readers.
* **Color Contrast ratios**: Never use `text-slate-400` or `text-slate-500` for readable labels, options, unselected tabs, placeholder tips, or helper text (e.g. inside `DropZone` or card layouts). Upgrade them to at least `text-slate-600` or `text-slate-700` to satisfy the minimum 4.5:1 ratio under WCAG AA rules.

### 2) SEO Heading Hierarchy
* **Single h1 Tag Restriction**: Every tool and category page must contain exactly one `<h1>` header corresponding to the main tool/category title. Do not duplicate `<h1>` tags in auxiliary guides or page description blocks (e.g., map them to standard semantic `<h2>` elements instead).

### 3) E2E Test Locator Practices
* **Avoid Strict Mode Selector Failures**: Playwright E2E tests run in strict mode. When asserting elements that could exist in multiple responsive drawers, transitions, or viewports (such as `h1`, `data-testid="main-content"`, or `div[role="button"]:has-text("Upload")`), always use `.first()` or scope locators to a parent container to avoid test failures.


## 22) Blog System Architecture & Adding Blog Articles

ToolVines includes a fully structured, SEO-optimized blog system:

### 1. Data Store
- **File**: `lib/blog-posts.ts`
- **Purpose**: Houses the database of all blog posts, containing parameters like `slug`, `title`, `excerpt`, `date`, `author`, `readTime`, `category`, and HTML/Markdown `content`.
- **Workflow for New Blogs**:
  To add a new article in the future, simply append a new object entry into the `blogPosts` array inside [blog-posts.ts](file:///d:/poc/TVREPO/lib/blog-posts.ts).
  
  Example structure:
  ```typescript
  {
    slug: 'my-new-article-slug',
    title: 'How to Build High-Performance Web Apps',
    excerpt: 'A brief 1-2 sentence preview text for search and listing pages.',
    date: 'July 15, 2026',
    author: 'Shyam Chaurasiya',
    readTime: '6 min read',
    category: 'Engineering',
    content: `
      <p class="lead font-medium text-slate-600 dark:text-slate-350">My introduction paragraph...</p>
      <h3 class="text-lg font-black text-slate-900 dark:text-slate-100 mt-6 mb-3">Subheading</h3>
      <p>Body copy goes here...</p>
    `
  }
  ```

### 2. Page & Dynamic Route Architecture
- **Listing Page**: [app/blog/page.tsx](file:///d:/poc/TVREPO/app/blog/page.tsx) renders the list cards, mapped from the central `blogPosts` database.
- **Dynamic Detail Page**: [app/blog/[slug]/page.tsx](file:///d:/poc/TVREPO/app/blog/[slug]/page.tsx) dynamically loads posts using Next.js static generation params.
  - **Next.js 15 Async Params Constraints**: Dynamic route parameters are Promises in Next.js 15. The `params` parameter must be typed as `Promise<{ slug: string }>` and unwrapped using `const { slug } = await params;` inside both `generateMetadata` and the `BlogPostPage` component function (which must be defined as an `async` function).
  - Pre-renders static files during build using `generateStaticParams`.

### 3. Sitemap Autodiscovery
- **Sitemap**: [app/sitemap.ts](file:///d:/poc/TVREPO/app/sitemap.ts) automatically maps over `blogPosts` and appends their canonical `/blog/[slug]` URLs to the generated XML sitemap. No manual sitemap registration is necessary when adding new articles.


## 23) SEO, Accessibility & CSP Compliance Standards

To preserve search engine indexation, accessibility conformance, and application security, all developers and AI assistants must follow these standards:

### 1) Relative Canonical URLs
- **Always Use Relative Paths in Metadata:** Define `alternates.canonical` and `openGraph.url` in individual page metadata exports using relative paths (e.g., `canonical: '/about'`, `canonical: '/blog'`) instead of environment-dependent absolute URLs (e.g., `${SITE_URL}/about`).
- **Dynamic Resolution:** Next.js resolves these relative paths against `metadataBase` at build/render time, outputting absolute URLs in the HTML head.
- **Preview Safeguard:** The root layout `metadataBase` in [app/layout.tsx](file:///d:/poc/TVREPO/app/layout.tsx) is configured to return the primary domain `https://toolvines.com` in all production and Vercel environments (while falling back to `localhost` in local development). This prevents Vercel preview environments from being crawled and indexed as duplicates.

### 2) Sequentially Descending Headings (Accessibility)
- **Do Not Skip Heading Levels:** Ensure headings decrease sequentially (e.g., `<h1>` followed by `<h2>`, followed by `<h3>`). Skipping levels (such as jumping from `<h2>` directly to `<h4>`) violates accessibility audits.
- **Card and Listing Elements:** Reusable cards (such as `ToolCard` in [components/tool-card.tsx](file:///d:/poc/TVREPO/components/tool-card.tsx)) must use `<h3>` elements for their titles rather than `<h4>` tags to maintain a valid document structure when listed directly inside `<h2>` section grids (e.g., "Popular Tools").

### 3) Content Security Policy (CSP) White-listing
- **Telemetry and External Scripts:** Any third-party scripts, tracking systems, or APIs (such as Microsoft Clarity or Google Tag Manager) must be authorized in [next.config.mjs](file:///d:/poc/TVREPO/next.config.mjs) CSP headers.
- **Clarity Scope:** Microsoft Clarity requires both script and connection endpoints. The script loader and backend telemetry endpoints must be whitelisted:
  - Add `https://*.clarity.ms` and `https://scripts.clarity.ms` to the `script-src` directive.
  - Add `https://*.clarity.ms` and `https://c.bing.com` to the `connect-src` directive.
- **Embed Isolation:** Ensure CSP updates are replicated across both the standard layout header rules and the embedded route (`/embed/:path*`) rules.

### 4) Public Root Assets
- **Root-served Assets:** Place files that must be served directly at the site root (such as `/ads.txt` or `/llms.txt`) inside the [public/](file:///d:/poc/TVREPO/public/) directory.
- **ads.txt:** Maintains advertising authorization. If programmatic ads are not active, a static placeholder with a contact line must be maintained to prevent programmatic spoofing.
- **llms.txt:** Maintains AI agent accessibility by mapping key developer endpoints and privacy/architecture constraints, ensuring an optimized experience for agentic crawlers.


## 24) Content Effectiveness, Layout Grids & Rating Widgets Standards

To maximize user trust and provide helpful content workflows:
1. **Interactive Tool Ratings:** Render interactive stars on each tool page that let users score their experience. Connect clicks to the feedback widget by dispatching an `open-feedback` custom event containing the `rating`, `toolId`, and `toolName`.
2. **Local Processing Guarantees:** Tool pages must include a prominent visual guarantee (e.g. `PrivacySecurityBadge`) stating that all files and computations run locally inside the client browser sandbox and are not uploaded to remote servers.
3. **Contextual Tutorials Sidebar:** Use a desktop-responsive layout grid (`lg:grid lg:grid-cols-3 lg:gap-8`) where the main tool area takes up `lg:col-span-2` and the sidebar widget (`lg:col-span-1`) displays matched tutorials from the central blog array.





