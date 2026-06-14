# Tool Catalog Migration Checklist

## Goal
Move from legacy single-file data coupling to a scalable catalog + renderer registry + per-tool manifest architecture suitable for adding many tools safely.

## Phase 1: Foundation
- [x] Add catalog types module.
- [x] Add catalog data module (tools, categories, FAQ, home content).
- [x] Add catalog helper accessors (get by id, related, category filters).
- [x] Add catalog barrel export for stable imports.

## Phase 2: Renderer Registry
- [x] Replace hardcoded tool if-chain with renderer registry map.
- [x] Keep image tools workflow props support (`workflowConfig`, `onResultChange`).
- [x] Keep non-image component contracts unchanged.

## Phase 3: Consumer Cutover
- [x] Migrate imports from legacy data module paths to `@/lib/catalog` in app/components/libs.
- [x] Keep route behavior and static params generation intact.
- [x] Keep SEO, related tools, and category counts behavior intact.

## Phase 4: Backward Compatibility
- [x] Temporary compatibility adapter used during cutover.
- [x] Compatibility adapter removed after full validation.

## Phase 5: Manifest-Driven Tool Config
- [x] Add per-tool manifest files for all current tools.
- [x] Add manifest registry accessor with defaults.
- [x] Move assistant UI config from policy file to manifests.
- [x] Move tool presets from page component to manifests.
- [x] Move schema defaults/customization to manifests.

## Phase 6: Validation Gates
- [x] `npm run lint`
- [x] `npm run typecheck`
- [x] `npm run build`

## Notes
- No URL changes made.
- No user-facing feature removals.
- Legacy compatibility adapter removed after successful migration validation.
