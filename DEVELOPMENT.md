# Development Guide

This guide documents the local setup, development workflows, quality gates, and testing standards for ToolVines.

---

## 1. Local Setup

### System Requirements
- **Node.js**: `>=20.11.0`
- **npm**: `>=10`

### Installation
Run the following command to install dependencies:
```bash
npm install
```

### Starting Development Server
To launch the developer mode with Hot Module Replacement (HMR):
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 2. Quality Gates

Before merging any code to production or submitting a Pull Request, you must execute the unified local quality gate to ensure zero regressions:

### The Unified Gate Command
```bash
npm run quality
```
This runs the following checks in sequence:
1. **Type Check**: Runs `tsc --noEmit` to verify type safety.
2. **Lint Check**: Runs `eslint` with `--max-warnings=0` to enforce strict formatting and rules.
3. **Production Build**: Compiles the application via Next.js Turbopack compiler (`next build`).
4. **Unit Tests**: Runs Vitest suite covering all utility logic and tool contracts.
5. **E2E Tests**: Runs Playwright E2E suite across Chromium, Firefox, and WebKit.

You can also run specific checkers individually:
- `npm run lint` — Lint code.
- `npm run type-check` — Typecheck code.
- `npm run test` — Run unit and component tests.
- `npm run test:coverage` — Run unit tests and generate coverage report (thresholds: Stmts >= 90%, Branches >= 85%, Funcs >= 90%, Lines >= 90%).
- `npm run test:e2e` — Run Playwright E2E tests.

---

## 3. Mandatory Testing Standards for New Tools

Every new tool page added to the catalog must fulfill the following automated testing requirements:

### 1) Unit and Component Tests
1. Create `[ToolName].test.tsx` in the same directory as the component.
2. Register the tool's interaction settings inside [tool-interaction-configs.ts](file:///d:/poc/TVREPO/test-utils/tool-interaction-configs.ts).
3. Call the contract test helper:
   ```typescript
   import { defineToolTests } from '@/test-utils/tool-test-factory';
   import MyTool from './MyTool';

   defineToolTests({ Component: MyTool, toolId: 'my-tool' });
   ```
4. Write custom unit tests underneath the factory call for complex edge cases, empty input validations, and calculation boundary values.

### 2) E2E and User Workflow Tests
If the tool uses complex browser-based interactions (such as multi-file ZIP generation, image manipulation, PDF parsing, or Monaco editor manipulation), add a spec file inside `test-utils/e2e/`:
- Test valid inputs, invalid structures, loading indicators, and error banners.
- Confirm download actions work and return the correct file extension/mimetype.
- If using third-party CDN libraries (like `pdf-lib`), mock the library in your E2E test using `page.addInitScript()` to maintain a fully offline-compliant test environment.

### 3) Accessibility (a11y)
- All interactive controls (buttons, inputs) must have text labels, placeholders, or explicit `aria-label` attributes.
- Running the real-browser accessibility validation E2E suite (`test-utils/e2e/accessibility.spec.ts`) automatically validates new routes.

### 4) SEO & Metadata
- Centralize metadata definition in `lib/catalog/data.ts`.
- Running the E2E SEO suite (`test-utils/e2e/seo-metadata.spec.ts`) automatically validates title, canonical link structure, meta description, and schema markup (e.g. FAQ, SoftwareApplication, and Breadcrumb JSON-LD).

### 5) Responsive Layout
- Layouts must be verified on Mobile (375x667), Tablet (768x1024), and Desktop (1280x800).
- Wrap page components with a `<main data-testid="main-content">` wrapper.
- Responsive layout specs will automatically scan landmarks and check visibility of headings/action components.

### 6) Visual Regression
- For tools with rich, visual UI components or complex rendering outputs, implement screenshot comparison tests using Playwright's `toHaveScreenshot`:
  ```typescript
  await expect(page.getByTestId('main-content')).toHaveScreenshot('tool-layout.png');
  ```
- Generate visual regression baselines or update them using:
  ```bash
  npx playwright test --update-snapshots
  ```
