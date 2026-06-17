# Contributing Guidelines

Thank you for contributing to ToolVines! To maintain high code quality, reliable performance, and 100% automated test coverage across our browser-based utility tools, we enforce a strict quality check workflow.

---

## 1. Development Workflow

Follow this workflow before submitting any Pull Request:

1. **Create a Branch**: Create a feature branch off of the main or dev branch:
   ```bash
   git checkout -b feature/my-new-tool
   ```
2. **Implement Your Tool**:
   - Write standard React components using clean CSS styling.
   - Register your tool metadata and presets in the catalog manifests.
3. **Write Tests**:
   - Add a unit and component test file (`[Tool].test.tsx`) using the centralized contract tester.
   - For interactive file or code-editor tools, write a Playwright E2E test in `test-utils/e2e/`.
4. **Run Verification Scripts**:
   You must run and pass the unified quality script locally:
   ```bash
   npm run quality
   ```
   *Note: PRs with failing quality scripts or missing tests will not be accepted.*

---

## 2. Mandatory Verification Gate

Before pushing your changes or opening a PR, ensure all 5 quality checks pass:

- **Lint Check**: Run `npm run lint` and verify there are **0 errors** and **0 warnings** (with `--max-warnings=0` enforced).
- **TypeScript**: Run `npm run type-check` to confirm no TypeScript compilation or type mismatch errors occur.
- **Unit & Component Coverage**: Run `npm run test:coverage` and ensure global thresholds are satisfied:
  - Statement Coverage: $\ge 90\%$
  - Branch Coverage: $\ge 85\%$
  - Function Coverage: $\ge 90\%$
  - Line Coverage: $\ge 90\%$
- **E2E Integration Checks**: Run `npm run test:e2e` and ensure all Playwright tests pass on **Chromium, Firefox, and WebKit**.
- **Production Build**: Run `npm run build` and ensure Next.js packages compile cleanly.

---

## 3. Code Standards & Best Practices

- **Strict Type Safety**: Avoid the use of `any` types. Provide robust interfaces or use `unknown`/helper-types where dynamic structures are handled.
- **Aesthetics & Styling**: Use vanilla Tailwind classes and ensure layout interfaces are responsive. UI elements should look modern, premium, and use curated palettes with harmonious hover/active state visual transitions.
- **Offline Reliability**: For tools relying on external library logic (like `jszip` or `pdf-lib`), isolate the integration and mock scripts/APIs inside E2E browsers to ensure tests can be run fully offline without CDN dependencies.
- **Clean Git Trees**: Add any coverage outputs or visual regression failures to `.gitignore` to keep local logs out of the codebase.
- **SEO & Accessibility**: Always declare proper page descriptions and metadata inside catalog configurations and structure HTML elements semantically (always supply `aria-label`, inputs associated with `<label>`, and proper image `alt` attributes).
