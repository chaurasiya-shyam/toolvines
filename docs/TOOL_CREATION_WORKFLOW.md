# Tool Creation Workflow

## Preferred Path
Use the generator:

- npm run create-tool -- --id=<tool-id> --name="<Tool Name>" --family=<family>

Valid families:
- pdf
- image
- document
- ai
- calculator
- utility
- developer

Family to renderer folder mapping:
- pdf -> components/tools/pdf/
- image -> components/tools/image/
- document -> components/tools/document/
- ai -> components/tools/ai/
- calculator -> components/tools/calculators/
- utility -> components/tools/utilities/
- developer -> components/tools/developer/

## Generator Outputs
- Catalog metadata entry in the correct family module under lib/catalog/tools/.
- Renderer component scaffold in components/tools/<family>/.
- Manifest scaffold in lib/catalog/manifests/.
- Manifest registry registration.
- Renderer registry registration.
- Integration checklist in lib/catalog/manifests/checklists/.

Note: Developer tools should use family `developer`, category `developer-tools`, and renderer components under components/tools/developer/.

## What The Generator Does Not Do
- It does not create a new category.
- It does not implement the actual tool logic.
- It does not create dedicated SEO landing routes.
- It does not tune final copy, FAQ, or HowTo content for you.

## Manual Completion Checklist
1. Implement actual tool logic in generated component.
2. Tune metadata (description, fullDescription, keywords, icon, ratings).
3. Tune manifest schema/presets/assistant.
4. Add optional `faq` or `howToSteps` only when the tool really benefits from them.
5. Verify canonical route and structured data behavior.
6. Run mandatory quality gates.

## Adding A New Category
Use a new category only when an existing family and category cannot describe the tool cleanly.

Required steps:
1. Add the new category object in lib/catalog/data.ts under `categories`.
2. Decide whether the category belongs to an existing family or whether you also need a new family.
3. If it belongs to an existing family, create tool entries in the matching file under lib/catalog/tools/.
4. If it needs a brand-new family, also update:
- lib/catalog/types.ts
- lib/catalog/schemas.ts
- scripts/create-tool.ts
- any UI filters that assume the old family list
5. Add category SEO content in lib/catalog/category-seo.ts.
6. Verify the category appears correctly in navigation, listings, sitemap, and filters.

## Mandatory Quality Gates
- npm run validate-tools
- npm run audit-tools
- npm run audit-seo
- npm run lint
- npm run typecheck
- npm run build

## Safe Release Reminder
- Do not change old tool IDs.
- Do not change canonical `/tools/<id>` URLs.
- Do not remove manifest or renderer registrations for existing tools.
