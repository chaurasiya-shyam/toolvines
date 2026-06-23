# ToolVines Tool Architecture (AI Handoff Guide)

This document explains how tools are structured in this codebase, how rendering and routing work, and exactly what files must be touched when adding a new tool.

Use this as the source of truth when asking any AI assistant to add or modify tools.

## 1) Architecture Overview

ToolVines uses a catalog-driven architecture:

1. Tool metadata is defined in one place.
2. Routing and SEO are generated from that metadata.
3. UI renderer selection is mapped by tool id.
4. Optional tool behavior (presets, assistant config, schema overrides) is defined in manifests.
5. Tool metadata is split by family under lib/catalog/tools for scale.
6. Renderer registration is split by family and aggregated through typed registries.
7. Metadata and schema output are generated through shared SEO builders.

Core idea: a tool is not fully integrated until metadata + renderer mapping + manifest registration are all wired.

## 2) Main Layers

### A) Data and Types

- [lib/catalog/types.ts](lib/catalog/types.ts): canonical tool, category, and manifest types.
- [lib/catalog/data.ts](lib/catalog/data.ts): category metadata, shared FAQs, and home-page content.
- [lib/catalog/availability.ts](lib/catalog/availability.ts): centralized runtime availability policy.
- [lib/catalog/tools](lib/catalog/tools): tool metadata split by family.
- [lib/catalog/manifests/registry.ts](lib/catalog/manifests/registry.ts): manifest registration and default merge behavior.
- [lib/catalog/category-seo.ts](lib/catalog/category-seo.ts): category hub SEO content.
- [lib/seo/metadata.ts](lib/seo/metadata.ts): shared metadata builders.
- [lib/seo/schema.ts](lib/seo/schema.ts): shared schema builders.

### B) Routing and Metadata

- [app/tools/[id]/page.tsx](app/tools/[id]/page.tsx): canonical tool page route.
- [app/[toolId]/page.tsx](app/[toolId]/page.tsx): top-level route that permanently redirects to canonical /tools/[id].
- [lib/seo-routes.ts](lib/seo-routes.ts): canonical route and dedicated intent route helpers.

### C) Page Composition

- [components/tool-page-view.tsx](components/tool-page-view.tsx): shared tool page shell (hero, interface, side panel, FAQ, schema).
- [components/tool-interface.tsx](components/tool-interface.tsx): tool renderer entry point.
- [components/tools/registry.tsx](components/tools/registry.tsx): aggregated typed renderer registry.
- [components/tools/**](components/tools): actual tool implementations by family.
- Shared tool UI primitives:
  - [components/tools/shared/AIRequirementAssistant.tsx](components/tools/shared/AIRequirementAssistant.tsx)
  - [components/tools/shared/PresetBar.tsx](components/tools/shared/PresetBar.tsx)
  - [components/tools/shared/DropZone.tsx](components/tools/shared/DropZone.tsx)
  - [components/tools/shared/ResultsSummaryCard.tsx](components/tools/shared/ResultsSummaryCard.tsx)

## 3) End-to-End Flow

1. User opens /tools/:id.
2. [app/tools/[id]/page.tsx](app/tools/[id]/page.tsx) validates tool availability and builds metadata.
3. It renders [components/tool-page-view.tsx](components/tool-page-view.tsx).
4. ToolPageView reads manifest via getToolManifest(tool.id).
5. ToolPageView renders ToolInterface with tool + workflow config.
6. [components/tool-interface.tsx](components/tool-interface.tsx) chooses renderer by tool id.
7. The selected tool component renders actual functionality.

## 4) File-Touch Matrix For Adding A New Tool

Always touch these files for a production-ready tool:

1. Add tool metadata:
- [lib/catalog/tools/*](lib/catalog/tools/*)

2. Add UI component:
- one of:
  - [components/tools/image](components/tools/image)
  - [components/tools/pdf](components/tools/pdf)
  - [components/tools/document](components/tools/document)
  - [components/tools/ai](components/tools/ai)
  - [components/tools/calculators](components/tools/calculators)
  - [components/tools/utilities](components/tools/utilities)

3. Register renderer mapping:
- family registry under [components/tools/**/registry.tsx](components/tools)

4. Add manifest file:
- [lib/catalog/manifests](lib/catalog/manifests)

5. Register manifest:
- [lib/catalog/manifests/registry.ts](lib/catalog/manifests/registry.ts)

6. If the tool needs category-level hub updates:
- [lib/catalog/category-seo.ts](lib/catalog/category-seo.ts)

7. If adding dedicated SEO landing routes:
- [lib/seo-routes.ts](lib/seo-routes.ts)
- relevant page under [app](app)

8. If SEO output needs a new pattern:
- [lib/seo/metadata.ts](lib/seo/metadata.ts)
- [lib/seo/schema.ts](lib/seo/schema.ts)

Reference checklist already present:
- [lib/catalog/manifests/NEW_TOOL_CHECKLIST.md](lib/catalog/manifests/NEW_TOOL_CHECKLIST.md)

## 5) Required Tool Metadata Fields

From [lib/catalog/types.ts](lib/catalog/types.ts):

- id
- name
- description
- fullDescription
- categoryId
- category
- family
- icon
- rating
- reviews
- keywords
- optional: featured, available
- optional: beta, premium, hidden, experimental, faq, howToSteps

Notes:

- id is the routing and renderer key. Keep it stable.
- available: false keeps tool out of generated static paths and user-facing routes.

## 6) Renderer Contract

[components/tools/registry.tsx](components/tools/registry.tsx) is the runtime renderer registry.

- Key is tool id string.
- Value is renderer function returning React node.
- [components/tool-interface.tsx](components/tool-interface.tsx) reads from that registry.
- Missing mapping means the page can load but no interface renders.

For image tools, follow existing prop pattern where useful:

- tool
- workflowConfig
- onResultChange

## 7) Manifest Contract

Manifest shape from [lib/catalog/types.ts](lib/catalog/types.ts):

- toolId
- presets
- assistant
- schema

Registry behavior in [lib/catalog/manifests/registry.ts](lib/catalog/manifests/registry.ts):

- default manifest values are merged with tool-specific manifest.
- schema is deep-merged with defaults.
- missing presets become empty array.
- missing assistant becomes null.

## 8) Routing and Canonical Rules

- Canonical route for tools is always /tools/:id via [app/tools/[id]/page.tsx](app/tools/[id]/page.tsx).
- Legacy or alternate top-level route /:toolId redirects permanently using [app/[toolId]/page.tsx](app/[toolId]/page.tsx).
- New intent landing pages should still align with canonical tool route strategy.

## 9) AI Prompt Template (Copy/Paste)

Use this prompt with any AI tool to add a new tool safely:

"Add a new tool in this repository following AI_TOOL_ARCHITECTURE.md.

Requirements:
1. Add metadata to the correct lib/catalog/tools family file.
2. Create tool component under the correct components/tools family.
3. Register renderer in components/tools/<family>/registry.tsx.
4. Create manifest in lib/catalog/manifests and register it in manifests/registry.ts.
5. Define valid/invalid test interaction presets in test-utils/tool-interaction-configs.ts.
6. Write contract unit tests by calling defineToolTests in the tool's test file, plus any custom specialized tests.
7. Update category SEO content if needed.
8. Ensure /tools/[id] metadata and centralized availability behavior remain consistent.
9. If needed, add dedicated intent route + seo-routes wiring.
10. Run 'npm run quality' (which executes typecheck, lint, build, unit tests, and E2E browser tests) and ensure everything passes with 0 failures."

## 10) Definition of Done

A tool is complete when:

1. It appears in catalog-driven listings.
2. /tools/:id resolves and renders the full interface.
3. Tool renderer is mapped in the family registry.
4. Manifest is present and registered.
5. Valid and invalid presets are registered in `test-utils/tool-interaction-configs.ts`.
6. Unit tests (`defineToolTests`) and coverage goals (statements >= 90%, branches >= 85%) are met.
7. Metadata, canonical behavior, and static params still work.
8. The unified quality gate (`npm run quality`) passes successfully.

## 11) Common Failure Modes

1. Added metadata but forgot family registry mapping.
2. Added manifest file but forgot registry import/registration.
3. Used mismatched ids between data, renderer, and manifest.
4. Added route but skipped canonical redirect strategy.
5. Marked available false accidentally, causing missing route generation.
6. Forgot to register interaction presets in `test-utils/tool-interaction-configs.ts`, causing contract test runs to skip workflow verification.

## 12) Testing & Quality Gates Architecture

We use a hybrid testing architecture to scale from 100-500 tools efficiently without writing verbose, redundant test suites:

### A) Centralized UI Contract Testing
Every tool has a dedicated `[ComponentName].test.tsx` file in its component directory. This file calls the centralized contract test runner:
```typescript
import { defineToolTests } from '@/test-utils/tool-test-factory';
import MyTool from './MyTool';

defineToolTests({
  Component: MyTool,
  toolId: 'my-tool',
});
```
This automatically verifies:
- Mounting and clean rendering.
- Basic accessibility compliance (screen reader labels, buttons with descriptive text).
- Preset workflow runs.
- Clipboard copy actions.
- File upload/dropzone handlers (if applicable).

### B) Interaction Presets Configuration
For the contract runner to test your tool's input-to-output workflow, you must register its fields and expected outputs in [test-utils/tool-interaction-configs.ts](file:///d:/poc/TVREPO/test-utils/tool-interaction-configs.ts):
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

### C) Specialized Logic Tests
For custom computations, canvas manipulation, or complex state models, append custom tests below the `defineToolTests` call in your `[ComponentName].test.tsx` file.

### D) Unified Quality Gate
Before submitting any code, developers or AI agents MUST run:
```bash
npm run quality
```
This script runs:
1. `typecheck`: TypeScript compiler sanity.
2. `lint`: ESLint warnings & error checks (zero warnings allowed).
3. `build`: Next.js Turbopack build sanity.
4. `test`: Vitest unit tests (with coverage checks).
5. `test:e2e`: Playwright E2E browser tests run against the production build server.

## 13) Coding Standards & ESLint Cleanliness Best Practices

To ensure ToolVines release pipeline checks pass cleanly (with `--max-warnings=0`), follow these strict guidelines when developing components:

### A) React State & Render Hook Optimizations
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

### B) Lucide Icon Element Name Collisions
* **Avoid Name Collisions for Icons**: Importing icon names like `Image` from `lucide-react` triggers standard JSX accessibility checks (like `jsx-a11y/alt-text`) because the linter assumes `<Image />` is a Next.js or React custom image element requiring an `alt` prop.
  * **Fix**: Alias the icon to `ImageIcon` during import:
    ```typescript
    import { Image as ImageIcon } from 'lucide-react';
    ```

### C) Image Rendering inside Client Tools
* **Use Standard HTML `<img>` elements for client-side processing**: For pixel extractions, image rotators, converters, exif readers, or background removals, Next.js optimized `<Image />` components are inappropriate as they require server optimization of static assets. ESLint is configured to allow `<img>` tags for this workspace (`@next/next/no-img-element: off`).

## 14) Phased Quality Standards & Common Failure Fixes

To maintain a 100% green pipeline and certify all components as launch-ready:

### A) Accessibility Standards (WCAG 2.2 Compliance)
* **SVG Alternatives (`svg-img-alt`)**: Interactive SVGs generated programmatically or via templates (like `QRCodeSVG`) must provide a `<title>` tag inside the SVG and have an `aria-label` or `aria-describedby` attribute to make them accessible to screen readers.
* **Color Contrast ratios**: Never use `text-slate-400` or `text-slate-500` for readable labels, options, unselected tabs, placeholder tips, or helper text (e.g. inside `DropZone` or card layouts). Upgrade them to at least `text-slate-600` or `text-slate-700` to satisfy the minimum 4.5:1 ratio under WCAG AA rules.

### B) SEO Heading Hierarchy
* **Single h1 Tag Restriction**: Every tool and category page must contain exactly one `<h1>` header corresponding to the main tool/category title. Do not duplicate `<h1>` tags in auxiliary guides or page description blocks (e.g., map them to standard semantic `<h2>` elements instead).

### C) E2E Test Locator Practices
* **Avoid Strict Mode Selector Failures**: Playwright E2E tests run in strict mode. When asserting elements that could exist in multiple responsive drawers, transitions, or viewports (such as `h1`, `data-testid="main-content"`, or `div[role="button"]:has-text("Upload")`), always use `.first()` or scope locators to a parent container to avoid test failures.

## 15) Suggested Maintenance

- Keep this file updated whenever architecture changes.
- Keep [lib/catalog/manifests/NEW_TOOL_CHECKLIST.md](lib/catalog/manifests/NEW_TOOL_CHECKLIST.md) and this guide aligned.


## 16) SEO, Accessibility & CSP Compliance Standards

To preserve search engine indexation, accessibility conformance, and application security, all developers and AI assistants must follow these standards:

### A) Relative Canonical URLs
- **Always Use Relative Paths in Metadata:** Define `alternates.canonical` and `openGraph.url` in individual page metadata exports using relative paths (e.g., `canonical: '/about'`, `canonical: '/blog'`) instead of environment-dependent absolute URLs (e.g., `${SITE_URL}/about`).
- **Dynamic Resolution:** Next.js resolves these relative paths against `metadataBase` at build/render time, outputting absolute URLs in the HTML head.
- **Preview Safeguard:** The root layout `metadataBase` in [app/layout.tsx](file:///d:/poc/TVREPO/app/layout.tsx) is configured to return the primary domain `https://toolvines.com` in all production and Vercel environments (while falling back to `localhost` in local development). This prevents Vercel preview environments from being crawled and indexed as duplicates.

### B) Sequentially Descending Headings (Accessibility)
- **Do Not Skip Heading Levels:** Ensure headings decrease sequentially (e.g., `<h1>` followed by `<h2>`, followed by `<h3>`). Skipping levels (such as jumping from `<h2>` directly to `<h4>`) violates accessibility audits.
- **Card and Listing Elements:** Reusable cards (such as `ToolCard` in [components/tool-card.tsx](file:///d:/poc/TVREPO/components/tool-card.tsx)) must use `<h3>` elements for their titles rather than `<h4>` tags to maintain a valid document structure when listed directly inside `<h2>` section grids (e.g., "Popular Tools").

### C) Content Security Policy (CSP) White-listing
- **Telemetry and External Scripts:** Any third-party scripts, tracking systems, or APIs (such as Microsoft Clarity or Google Tag Manager) must be authorized in [next.config.mjs](file:///d:/poc/TVREPO/next.config.mjs) CSP headers.
- **Clarity Scope:** Microsoft Clarity requires both script and connection endpoints. The script loader and backend telemetry endpoints must be whitelisted:
  - Add `https://*.clarity.ms` and `https://scripts.clarity.ms` to the `script-src` directive.
  - Add `https://*.clarity.ms` and `https://c.bing.com` to the `connect-src` directive.
- **Embed Isolation:** Ensure CSP updates are replicated across both the standard layout header rules and the embedded route (`/embed/:path*`) rules.

### D) Public Root Assets
- **Root-served Assets:** Place files that must be served directly at the site root (such as `/ads.txt` or `/llms.txt`) inside the [public/](file:///d:/poc/TVREPO/public/) directory.
- **ads.txt:** Maintains advertising authorization. If programmatic ads are not active, a static placeholder with a contact line must be maintained to prevent programmatic spoofing.
- **llms.txt:** Maintains AI agent accessibility by mapping key developer endpoints and privacy/architecture constraints, ensuring an optimized experience for agentic crawlers.


## 17) Content Effectiveness, Layout Grids & Rating Widgets Standards

To maximize user trust and provide helpful content workflows:
1. **Interactive Tool Ratings:** Render interactive stars on each tool page that let users score their experience. Connect clicks to the feedback widget by dispatching an `open-feedback` custom event containing the `rating`, `toolId`, and `toolName`.
2. **Local Processing Guarantees:** Tool pages must include a prominent visual guarantee (e.g. `PrivacySecurityBadge`) stating that all files and computations run locally inside the client browser sandbox and are not uploaded to remote servers.
3. **Contextual Tutorials Sidebar:** Use a desktop-responsive layout grid (`lg:grid lg:grid-cols-3 lg:gap-8`) where the main tool area takes up `lg:col-span-2` and the sidebar widget (`lg:col-span-1`) displays matched tutorials from the central blog array.



