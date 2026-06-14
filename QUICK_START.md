# ToolVines - Quick Start Guide

Welcome to ToolVines! This is a production-ready Next.js 16 application featuring a premium online tools platform.

## Download & Extract

1. **Download** the `toolvines-complete.tar.gz` file
2. **Extract** it:
   ```bash
   tar -xzf toolvines-complete.tar.gz
   cd v0-project
   ```

## Installation

### Option 1: Using pnpm (Recommended)
```bash
pnpm install
pnpm dev
```

### Option 2: Using npm
```bash
npm install
npm run dev
```

### Option 3: Using Yarn
```bash
yarn install
yarn dev
```

The app will start at `http://localhost:3000`

## What's Included

✅ **Complete Platform**
- 50+ tool entries with mock data
- 8 categories with filtering
- Search functionality across tools
- Responsive design (mobile, tablet, desktop)

✅ **Modern Tech Stack**
- Next.js 16 with App Router
- React 19.2 with Server Components
- Tailwind CSS v4 with custom design tokens
- TypeScript for type safety

✅ **Pre-built Components**
- Navbar with mobile menu
- Footer with footer links
- Tool cards with ratings
- Hero, Features, FAQ sections
- Category grids
- Search interface

✅ **Pages Ready to Use**
- Homepage with 6 major sections
- Tools directory with search
- Tool detail pages
- Category browsing
- Category-filtered views

## Project Structure

```
v0-project/
├── app/                      # Next.js app router pages
│   ├── page.tsx             # Homepage
│   ├── layout.tsx           # Root layout
│   ├── globals.css          # Design system & tokens
│   ├── tools/               # Tools directory & details
│   └── categories/          # Category pages
├── components/              # Reusable React components
│   ├── navbar.tsx           # Navigation
│   ├── footer.tsx           # Footer
│   ├── tool-card.tsx        # Tool card component
│   └── sections/            # Homepage sections
├── lib/
│   ├── catalog/             # Data, helpers, manifests, registry
│   └── utils.ts             # Utility functions
└── package.json             # Dependencies
```

## Key Files to Customize

1. **`lib/catalog/data.ts`** - Add, remove, or modify tools/categories/FAQ entries
2. **`lib/catalog/manifests/registry.ts`** - Register tool manifests
3. **`lib/catalog/manifests/*.manifest.ts`** - Configure per-tool presets, assistant UI, and schema
4. **`app/globals.css`** - Change colors and design tokens
5. **`components/navbar.tsx`** - Customize navigation
6. **`components/footer.tsx`** - Update footer links

## Build for Production

```bash
pnpm build
pnpm start
```

## Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

## Design System Colors

- **Primary**: Indigo (#4f46e5)
- **Secondary**: Teal (#0d9488)
- **Backgrounds**: Slate 50-900

All colors can be customized in `app/globals.css`

## Available Routes

- `/` - Homepage
- `/tools` - All tools with search
- `/tools/[id]` - Individual tool details
- `/categories` - Browse all categories
- `/categories/[id]` - Tools filtered by category

## Next Steps

1. Explore the homepage - view all sections
2. Try the search functionality
3. Click tools to see detail pages
4. Customize colors in `globals.css`
5. Add your own tools to `lib/catalog/data.ts` and create matching manifests
6. Deploy to Vercel

## Documentation

Full documentation is available in:
- `README.md` - Complete technical documentation
- `TOOLVINES_DESIGN_SYSTEM.md` - Detailed design specifications

## Troubleshooting

**Port 3000 already in use:**
```bash
pnpm dev -p 3001  # Use different port
```

**Build fails:**
```bash
rm -rf node_modules .next
pnpm install
pnpm build
```

**Changes not appearing:**
- Clear browser cache (Cmd+Shift+R / Ctrl+Shift+R)
- Restart dev server

## Support

For questions or issues:
1. Check the full README.md
2. Review the design system documentation
3. Inspect component files in `/components`

---

**Ready to customize?** Start by editing `lib/catalog/data.ts` and `lib/catalog/manifests/` to add your own tools!

Happy building! 🚀
