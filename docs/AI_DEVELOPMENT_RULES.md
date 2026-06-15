# AI Development Rules

## Non-Negotiable Compatibility
- Preserve URLs, redirects, IDs, manifests, metadata contracts, and component APIs.
- Favor additive changes over destructive refactors.
- Keep existing imports and exports stable unless migration is explicitly planned.

## Validation Gates (Required)
1. npm run validate-tools
2. npm run audit-tools
3. npm run audit-seo
4. npm run lint
5. npm run typecheck
6. npm run build

## Tool Data Standards
- Every tool must include complete metadata.
- Family and category values must be valid.
- Optional feature flags: beta, premium, hidden, experimental.
- Optional SEO support: faq and howToSteps.
- Put tool metadata in the correct file under lib/catalog/tools/.
- Add new categories to lib/catalog/data.ts only when needed.

## Rendering Standards
- Register each tool in dynamic renderer map.
- Keep shared props and signatures backward-compatible.
- Ensure unavailable and hidden states are handled safely.
- Avoid showing the same tool twice in the same page section or page flow.

## SEO Standards
- Keep canonical route pointing to /tools/:id.
- Ensure OpenGraph and Twitter metadata remain present.
- Use internal linking sections to improve crawl depth.
- Keep category hub content aligned with category SEO config.
