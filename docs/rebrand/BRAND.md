# ToolVines brand direction (rebrand, Dec 2026)

## What is wrong today
- Every surface competes for attention: rainbow gradients (indigo, violet, cyan, pink), glowing blobs, neo-brutalist offset shadows, 3D tilt cards, animated network backgrounds. Together they read as a template, not a company.
- No single brand colour. Indigo is the default primary, and users can also switch to emerald, violet, rose or amber, so the product has five faces.
- The homepage has 12 sections and tells the same story (fast, private, free) four times.
- The logo is a document card with a gradient T and V, six gradients in one 512 px icon. It blurs at favicon size.
- The catalogue mixes serious tools (PDF, GST, EMI) with novelty pages (what-if simulators, random curiosity). A serious user sees both on the same grid.

## Positioning
**ToolVines: the private toolkit for everyday work.** PDFs, images, money and code, done in the browser. Files stay on the device where the tool says so.

One promise, said once, backed by proof on every tool page (the data-handling badge that already exists).

Audience order: Indian students and working professionals first (GST, EMI, SIP, land units, exam photo resizing), then global developers and office users.

## Name treatment
- Wordmark **ToolVines**, one word, capital T and V, set in Plus Jakarta Sans 700 with -2% tracking. Never all caps, never a gradient.
- In running text: ToolVines. Domain: toolvines.com.

## Logo
- Mark: a rounded-square tile in Vine green. Inside, a single white stroke draws a V whose right arm turns into a tendril and ends in a small marigold leaf. The V is the "Vines", the tendril says things are connected, the leaf is the one warm accent.
- Two colours only, flat, no gradients, so it holds up at 16 px (favicon) and as an Android adaptive icon.
- Files: `public/icon.svg` (mark), `public/icon-light.svg` (mark on dark), `public/favicon.svg`, `public/brand/toolvines-wordmark.svg` (lockup).

## Colour
| Token | Light | Use |
|---|---|---|
| Vine 600 (primary) | `#147A5C` | Buttons, links, focus ring, active states. White text passes AA. |
| Vine 700 | `#0E5E47` | Hover and pressed |
| Vine 50 / 100 / 200 | `#EEF7F2` / `#D7EEE3` / `#B0DCC8` | Selected rows, soft badges, highlights |
| Ink 900 | `#0F1A16` | Text and dark surfaces (a green-black, not pure slate) |
| Paper | `#F7F8F6` | Page background (warm off-white) |
| Marigold 500 | `#E9A23B` | The leaf in the logo and at most one highlight per screen ("New", streaks). Never for buttons. |
| Category accents | muted, desaturated versions of today's category colours | Only on the small category icon, never on whole cards |

Dark mode uses Ink 950 `#0A120F` background, Ink 900 cards and Vine 400 `#3FB58A` as primary.

The five user-pickable brand themes go away: one product, one colour.

## Type
- Headings: Plus Jakarta Sans 700, tracking -0.02em, sizes 44/32/24/20 on desktop, 32/26/22/18 on mobile.
- UI and body: Inter 400/500/600, 16 px base, line height 1.6.
- Numbers in calculators: Inter with tabular figures.
- Both fonts are already self-hosted, so no new font cost.

## Spacing, shape, depth
- 4 px grid. Section rhythm 64 px desktop, 40 px mobile.
- Radius: 12 px cards, 10 px buttons and inputs, 999 px chips.
- Depth: 1 px hairline borders (`#E3E7E4`) and one soft shadow for floating things only (menus, dialogs). No glows, no offset shadows, no 3D tilt.

## Components
- Primary button: solid Vine 600, white text, 44 px tall (48 px on mobile).
- Secondary button: white with hairline border, Ink text.
- Tool card: white, hairline border, category icon in a 40 px soft tile, name, one-line description, data-handling badge. Hover raises the border to Vine 200, nothing moves.
- Search is the hero of the homepage, not a CTA button pair.
- Badges: "Stays on your device" (Vine), "Uses our server" (neutral). Both already come from `getDataHandling`.

## Motion
- 150 ms ease-out for hover and focus, 200 ms for menus. No looping background animation. Respect `prefers-reduced-motion` everywhere.

## Empty, loading, error states
- Empty: one line of plain text with the next step and the accepted formats, e.g. "Drop PDF files here, or choose files. Up to 100 MB each."
- Loading: skeleton blocks in Paper/Vine 50, plus a progress bar with a percentage for file work.
- Error: a plain sentence with what went wrong and what to do, red text only on the message line, never a red page.

## Mobile app
- Same mark as the app icon (Vine tile, white V, marigold leaf).
- Header: Ink 900 bar with the mark and wordmark; content on Paper.
- Primary actions in Vine 600, 48 px targets, one column of large tiles for the main tools.

## Homepage structure (from 12 sections to 6)
1. Hero: one-line promise, search, and 6 shortcuts to the most used tools.
2. Most used tools grid (8).
3. Browse by category (core categories with tool counts).
4. Why ToolVines: three short points (private where it says so, no watermarks or sign-up, made for India-first tasks).
5. FAQ (kept for SEO, same questions).
6. Closing search prompt.

## Catalogue
See `tool-audit.md`: 312 tools today, 206 after merging duplicates and cutting thin pages, plus 17 learning pages moved to an Explore section. Every merged or cut URL gets a 301.
