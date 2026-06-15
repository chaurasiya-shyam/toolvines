# Simple Guide: How To Add A New Tool Or A New Category

This guide is written in simple language.

## 1. If you want to add a new tool
Think of a tool like a new shop item.
To add it, ToolVines needs to know:
- what the tool is called
- which category it belongs to
- which screen should open for it
- which extra settings or SEO details belong to it

### Easiest way
Run:

```bash
npm run create-tool -- --id=your-tool-id --name="Your Tool Name" --family=image
```

Example:

```bash
npm run create-tool -- --id=png-to-webp --name="PNG to WebP" --family=image
```

This command creates:
- the tool entry in the correct catalog file
- a basic component file
- a manifest file
- renderer registration
- a checklist file

### After that, you still need to do these things
1. Open the generated component and build the real tool logic.
2. Improve the title, description, full description, and keywords.
3. Check whether the tool needs FAQ or HowTo steps.
4. Run all checks.

Checks:

```bash
npm run validate-tools
npm run audit-tools
npm run audit-seo
npm run lint
npm run typecheck
npm run build
```

## 2. If you want to add a new category
A category is like a shelf or section.
Examples today are PDF Tools, Image Tools, and Utilities.

Only create a new category when the tool does not fit well inside an existing one.

### Steps to add a new category
1. Add the category inside `lib/catalog/data.ts`.
2. Add category SEO content inside `lib/catalog/category-seo.ts`.
3. Decide whether this new category belongs to an existing family.

### What is a family?
A family is the bigger technical group.
Current families are:
- pdf
- image
- document
- ai
- calculator
- utility

A category and a family are not always the same thing.

Example:
- Category: Passport Photo Tools
- Family: image

That means you may add a new category without creating a new family.

## 3. If you need a brand-new family also
This is a bigger change.
You must update:
- `lib/catalog/types.ts`
- `lib/catalog/schemas.ts`
- `scripts/create-tool.ts`
- catalog files under `lib/catalog/tools/`
- filters or UI parts that assume the old family list

Only do this when really necessary.

## 4. Important rules
- Do not change old tool IDs.
- Do not change old URLs.
- Do not remove old manifests.
- Do not remove old renderer registrations.
- Keep `/tools/tool-id` as the main tool URL.

## 5. Simple mental model
To make a new tool work, 4 things must exist:
1. Catalog entry
2. UI component
3. Renderer registration
4. Manifest registration

If one of these is missing, the tool will not be fully connected.

## 6. Before you finish
Always run:

```bash
npm run validate-tools
npm run audit-tools
npm run audit-seo
npm run lint
npm run typecheck
npm run build
```

If all pass, the new tool or category is usually safe to continue with.
