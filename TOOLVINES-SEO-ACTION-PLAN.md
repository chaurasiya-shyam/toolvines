# ToolVines.com — SEO Action Plan & Priority Matrix

**Status:** Completed & Staged  
**Scope:** Architecture, On-Page SEO, Content Engine, Schema, Agentic Discovery

---

## Priority Matrix & Implementation Targets

```
┌────────────────────────────────────────────────────────────────────────┐
│ P0 — CRITICAL (Zero-Tolerance: Soft-404s, Redirect Chains, Hostnames)  │
├────────────────────────────────────────────────────────────────────────┤
│ • Kill soft-404 catch-alls: call notFound() on invalid tool/intent IDs  │
│ • Enforce 301/308 redirects for /wp-sitemap.xml to /sitemap.xml         │
│ • Validate apex to www redirection without chaining                     │
├────────────────────────────────────────────────────────────────────────┤
│ P1 — HIGH (Crawl Efficiency, Agent Readiness, ARD 1.0 Spec)            │
├────────────────────────────────────────────────────────────────────────┤
│ • Deploy /.well-known/ai-catalog.json conforming to ARD 1.0            │
│ • Add Content-Signal: search=yes, ai-input=yes, ai-train=no headers    │
│ • Add Vary: Accept and Link: </llms.txt>; rel="alternate" headers      │
├────────────────────────────────────────────────────────────────────────┤
│ P2 — MEDIUM (Content Quality, E-E-A-T, How-To Archetypes)              │
├────────────────────────────────────────────────────────────────────────┤
│ • Remove repetitive AI bolding sentences from content generator        │
│ • Implement 4 specialized operational How-To archetypes                │
│ • Build 5 family-specific 10-item FAQ pools                            │
│ • Implement Technical Architecture & Security Factsheets in UI         │
├────────────────────────────────────────────────────────────────────────┤
│ P3 — LOW (Continuous Verification & Tooling)                            │
├────────────────────────────────────────────────────────────────────────┤
│ • Provide PowerShell-native Claude SEO execution script (seo.ps1)       │
│ • Verify 100/100 across internal diagnostic test suites                │
└────────────────────────────────────────────────────────────────────────┘
```

---

## Detailed Task Specifications

### Task 1: Strict HTTP 404 Response Enforcement
- **Files:** `app/[toolId]/page.tsx`, `app/tools/[id]/page.tsx`
- **Action:**
  - Replace fallback metadata generation with explicit Next.js `notFound()` invocation.
  - Set `dynamicParams = false` on static tool detail routes.
- **Validation:** Test unknown probe path: must return HTTP 404 with custom 404 layout.

### Task 2: AI Catalog & Machine Discovery (ARD 1.0)
- **Files:** `public/.well-known/ai-catalog.json`, `app/layout.tsx`, `next.config.mjs`
- **Action:**
  - Write valid ARD 1.0 schema linking to `agent-card.json` and `mcp-server-card.json`.
  - Add `<link rel="ai-catalog" ...>` in root `<head>`.
  - Add `Link` header in `next.config.mjs`.
- **Validation:** Execute `agentic_check.py` python validation: return `errors: []`, `warnings: []`.

### Task 3: Content Quality & Anti-AI Footprint Overhaul
- **Files:** `lib/seo/content-generator.ts`, `components/tool-page-sections.tsx`
- **Action:**
  - Strip redundant keyword repetition blocks.
  - Specialize instructions into:
    1. *Calculators*: Enter variables, select period/currency, review amortization/breakdown.
    2. *Developer*: Paste payload/code, configure flags, copy formatted output.
    3. *Image/PDF*: Drag-and-drop file, set target parameters, download processed result.
    4. *Generators*: Specify requirements/length, inspect live preview, export.
  - Upgrade About section into a verifiable Technical Factsheet (Engine, Memory Model, Network Egress).
- **Validation:** Run `pnpm validate-seo`, `pnpm audit-seo`, and verify ESLint compliance.

### Task 4: Sitemaps & Canonical Normalization
- **Files:** `next.config.mjs`, `app/sitemap.xml/route.ts`
- **Action:**
  - Add 301 redirects for speculative sitemap index locations (`/wp-sitemap.xml`, `/sitemap_index.xml`, `/sitemap-index.xml`).
  - Verify segmented sitemaps (`editorial`, `tools`, `categories`, `developer`, `finance`, `image`, `pdf`, `programmatic`, `calculators`).
- **Validation:** Run `pnpm vitest run test-utils/seo-integration.test.ts`.

