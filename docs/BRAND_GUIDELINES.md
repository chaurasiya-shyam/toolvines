# ToolVines Official Brand & Visual Style Guidelines (10/10)

This document outlines the official brand identity standards, logo usage, color tokens, and design specifications for **ToolVines**.

---

## 1. Brand Mark Overview

The ToolVines brand mark consists of two core elements:
1. **Document Silhouette Card**: A geometric paper sheet with 9 margin-to-margin ruling lines and a colorful folded top-right corner, communicating PDFs, text documents, code utilities, and file tools.
2. **Interlocking TV Monogram**: A bold **T** stem integrated with an electric **V** checkmark, representing **ToolVines** and signifying fast, accurate tool completion.

---

## 2. Official Color Palette & Tokens

### Primary Brand Gradients
- **"Tool" Sapphire Gradient**: `#1D4ED8` (Blue 700) → `#0284C7` (Sky 600) → `#06B6D4` (Cyan 500)
- **"Vines" Electric Gradient**: `#4338CA` (Indigo 700) → `#6D28D9` (Violet 700) → `#9333EA` (Purple 600)

### Theme Variants
- ☀️ **Light Theme Vector**: `public/icon-light.svg` (White document silhouette with `#CBD5E1` border and vibrant cyan-indigo fold)
- 🌙 **Dark Theme Vector**: `public/icon.svg` (Dark slate `#0F172A` document silhouette with `#334155` border and glowing cyan-violet fold)

---

## 3. Sub-Brand Product Suite System

ToolVines organizes its 300+ tools into 5 primary product suites, each featuring a distinct 2-letter badge accent:

| Hub Suite | Badge Code | Theme Accent | Gradient Hex Stops |
| :--- | :---: | :--- | :--- |
| **PDF Tools** | `PDF` | Rose / Crimson | `#E11D48` → `#F43F5E` |
| **Image Tools** | `IMG` | Cyan / Sky Blue | `#0284C7` → `#38BDF8` |
| **Developer Suite** | `DEV` | Indigo / Violet | `#4F46E5` → `#818CF8` |
| **Document Suite** | `DOC` | Amber / Gold | `#D97706` → `#F59E0B` |
| **Calculators Suite** | `CALC` | Emerald / Mint | `#059669` → `#34D399` |

---

## 4. Logo File Asset Directory

```
public/
├── icon-light.svg         <-- Primary Light Mode Vector Mark
├── icon.svg               <-- Primary Dark Mode Vector Mark
├── favicon.svg            <-- Vector Favicon (Theme-aware)
├── favicon.ico            <-- Multi-res ICO (16/32/48px)
├── logo.png               <-- 512x512 PNG Render
├── apple-touch-icon.png   <-- 180x180 iOS Home Screen Icon
├── icon-192.png           <-- 192x192 Web App Icon
├── icon-512.png           <-- 512x512 Web App Icon
└── og-image.png           <-- 1200x630 Social Preview Card
```

---

## 5. Asset Generation Commands

To re-generate all PNG icons and social cards from vector sources:

```bash
node scripts/generate-brand-assets.mjs
node scripts/generate-og-image.mjs
```
