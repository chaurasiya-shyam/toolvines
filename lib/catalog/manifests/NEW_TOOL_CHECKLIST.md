# New Tool Checklist

Use this checklist whenever adding a new tool so architecture, SEO, and UX stay consistent.

## 1. Catalog Entry
- Add the tool object in `lib/catalog/data.ts`.
- Ensure fields are complete: id, name, description, fullDescription, categoryId, category, family, icon, rating, reviews, keywords.
- Set `available: false` only if it should be hidden from live tool routes.

## 2. Tool UI Component
- Create or reuse a renderer component in `components/tools/...`.
- Register the component in `components/tool-interface.tsx`.
- If image workflow props are needed, support `workflowConfig` and `onResultChange`.

## 3. Manifest File
- Create `lib/catalog/manifests/<tool-id>.manifest.ts`.
- Add assistant config only when it meaningfully improves input-to-setting flow.
- Add presets when there are known standard targets (exam/form/workflow presets).
- Add schema overrides only when defaults are insufficient.

## 4. Manifest Registry
- Import and register the new manifest in `lib/catalog/manifests/registry.ts`.
- Confirm `getToolManifest(tool.id)` returns expected presets and assistant config.

## 5. Tool Route SEO
- Confirm `/tools/[id]` page metadata is generated correctly from the tool entry.
- Verify canonical URL resolves to `/tools/<tool-id>`.
- Ensure Open Graph + Twitter metadata include image and summary_large_image card.

## 6. Optional Dedicated Landing Routes
- If the tool has high-intent keywords, add dedicated routes in `app/...`.
- Add those paths to `lib/seo-routes.ts` when relevant.
- Ensure landing pages include canonical, Open Graph, and Twitter metadata.

## 7. Sitemap and Robots Consistency
- Ensure new canonical routes are discoverable via sitemap route generation.
- Keep non-index pages controlled with page-level robots metadata.

## 8. UX and Validation
- Editing should be permissive; strict validation should run on action/submit.
- Avoid intrusive on-change blocking behavior.
- Use consistent status and result patterns already used by existing tools.

## 9. Accessibility, Testing and Performance
- Ensure labels and interactive controls are keyboard and screen-reader friendly.
- Create a dedicated unit test file `[ComponentName].test.tsx` and register contract tests using `defineToolTests`.
- Register valid and invalid interaction presets in `test-utils/tool-interaction-configs.ts` for automated workflow tests.
- Keep layout responsive on mobile, tablet, and desktop.
- Avoid unnecessary client-side weight and duplicate processing.

## 10. Final Verification Gate
Run all checks before shipping:
- Run the unified quality checker:
  ```bash
  npm run quality
  ```
  (This runs `npm run typecheck`, `npm run lint`, `npm run build`, `npm run test` with coverage, and `npm run test:e2e` against the production server in sequence.)

## 11. Migration Safety Reminder
- Do not reintroduce legacy data access paths.
- Keep all new tool wiring on catalog + manifest architecture.
