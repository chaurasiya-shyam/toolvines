# AI Tool Architecture

## Core Principles
- Tool integration is catalog-driven and id-centric.
- Canonical tool route is /tools/:id.
- Legacy top-level /:toolId redirects permanently to canonical routes.
- Tool renderer selection is centralized in components/tool-interface.tsx.
- Tool manifests are centralized and resolved via lib/catalog/manifests/registry.ts.
- Tool metadata is split by family under lib/catalog/tools/ for scale.
- Tool renderers are registered through typed family registries.
- Metadata and schema output should use shared SEO builders.

## Required Integration Layers
1. Category entry in lib/catalog/data.ts when a new category is needed.
2. Catalog metadata entry in lib/catalog/tools/*.ts.
2. Renderer component in components/tools/<family>/.
3. Renderer registration in components/tool-interface.tsx.
4. Manifest file in lib/catalog/manifests/<tool-id>.manifest.ts.
5. Manifest registration in lib/catalog/manifests/registry.ts.
6. Category SEO content in lib/catalog/category-seo.ts when relevant.
7. Family renderer registry in components/tools/<family>/registry.tsx.

## SEO Architecture
- Page metadata for tool pages is generated in app/tools/[id]/page.tsx.
- ToolPageView provides structured data for SoftwareApplication, FAQ, Breadcrumb, and optional HowTo.
- Sitemap is generated dynamically in app/sitemap.ts, listing tools, categories, search intents, and blog posts.
- Category hubs can include intro content, featured tools, related categories, FAQ, and schema.
- Shared helpers in lib/seo/metadata.ts and lib/seo/schema.ts should be preferred over ad hoc metadata assembly.
- Dynamic blog details routes resolve using Next.js 15 async promise unwrapping.

## Safety Requirements
- Never change existing tool IDs.
- Never change canonical route behavior.
- Keep all additive changes backward-compatible.
- Run validate-tools, audit-tools, audit-seo, lint, typecheck, and build before merging.

## Automation
- `npm run create-tool` scaffolds a new tool in an existing family.
- `npm run validate-tools` checks catalog, routes, manifests, renderers, and metadata basics.
- `npm run audit-tools` prints catalog health.
- `npm run audit-seo` prints SEO quality findings.
- `npm run audit-recommendation-ctr -- <events-file>` reports recommendation CTR by section and rank from analytics exports.
