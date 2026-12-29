# Adding or changing a tool

## Before you start

Add a tool only when people search for it and it does the job better than what we already have. One excellent tool with options beats three thin ones. A weak tool should be merged or retired.

## Create one

```bash
pnpm create-tool -- --id=<id> --name="<Name>" --family=<family>
```

Families: `pdf`, `image`, `document`, `ai`, `calculator`, `utility`, `developer`. This writes and registers:

| Part | Place |
| --- | --- |
| Catalogue entry | `lib/catalog/tools/<family>.ts` |
| Component and its test | `components/tools/<family>/` |
| Renderer | `components/tools/<family>/registry.tsx` |
| Manifest | `lib/catalog/manifests/<id>.manifest.ts` and `registry.ts` |
| Test values | `test-utils/tool-interaction-configs.ts` |

Then write the tool, its description, FAQ and steps, and check these:

- `lib/catalog/data-handling.ts`: add the tool if it calls a server or an outside service. The page shows this text, so it must be true.
- `lib/catalog/tool-families.ts`: its place in the menu.
- `lib/catalog/category-seo.ts`: only if the category page needs it.

The `id` is the web address. Never change it.

## How a page is put together

`app/tools/[id]/page.tsx` finds the tool and its metadata, `components/tool-page-view.tsx` draws the page, and `components/tool-interface.tsx` picks the component from the registries.

## Design rules

- The main control is visible without scrolling, on a phone too. No banner, tour or heading above it.
- One main button. Its label says what happens: "Compress PDF", "Download".
- Everyday words. No "payload", "engine", "configure" or "leverage".
- Text at least 14 px, buttons at least 44 px high, contrast at least 4.5 to 1. Test both themes.
- Never invent a result. If a service does not answer, say so.
- Never return a larger file from a compressor.
- Say "works offline" or "not uploaded" only for tools marked `local`.
- Shared parts are in `components/tools/shared/` and `components/maps/`. Use them before making new ones.

## Code rules

- Do not call a state setter directly inside `useEffect`; compute the value instead. ESLint stops it.
- Rename lucide's `Image` to `ImageIcon` when importing it.
- Use plain `<img>` for pictures the visitor adds.
- Canonical addresses are relative, such as `/about`.
- New outside addresses must work with the security header in `next.config.mjs` and `infra/lib/edge-stack.ts`.

## Retire a tool

1. Add `"<id>": "<best replacement>"` to `lib/catalog/retired-tools.json`. Old links then redirect on both hosts.
2. Remove the catalogue entry, manifest, renderer, component, test, guide and menu entry.
3. Run `pnpm validate-tools`.

## Checks

Run the list in `CLAUDE.md`, section 4, before every commit.
