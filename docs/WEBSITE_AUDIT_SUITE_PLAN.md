# Website Audit Suite & SEO Analyzer: Future Implementation Plan

This document outlines the architectural design, directory configuration, crawler logic, and interface blueprints for the **Website Audit Suite** on ToolVines.

---

## 1. Vision & Architecture

The **Website Audit Suite** is a browser-triggered, server-assisted SEO crawling and analysis tool. It will allow users to input any URL and receive a technical, SEO, accessibility, and performance audit in under 30 seconds.

### Category & Subdomain Layout
* **`seo.toolvines.com`** (Category Subdomain): Links to the `seo-tools` category page listing all SEO analyzers.
* **`audit.toolvines.com`** (Tool Subdomain): Points directly to the `website-audit` tool (meaning users typing `audit.toolvines.com` land straight on the scan analyzer).

---

## 2. Directory & Configuration Changes

To register this tool and its subdomains in the ToolVines catalog, follow this configuration guide:

### A. Subdomain Mapping (`proxy.ts`)
Add routing coordinates to the Next.js middleware in [proxy.ts](file:///d:/poc/TVREPO/proxy.ts):
```typescript
const CATEGORY_SUBDOMAINS = {
  // ...
  seo: '/categories/seo-tools',
};

const TOOL_SUBDOMAINS = {
  // ...
  audit: 'website-audit',
};
```

### B. Category Registration (`lib/catalog/data.ts`)
Add the `seo-tools` category object to the `categories` array in [data.ts](file:///d:/poc/TVREPO/lib/catalog/data.ts):
```typescript
{
  id: 'seo-tools',
  name: 'SEO & Website Audit Tools',
  icon: '📈',
  description: 'Audit website SEO, metadata, page headings, links, security, and accessibility with zero paid APIs.',
  subdomain: 'seo',
}
```

### C. Create SEO Catalog Metadata (`lib/catalog/tools/seo.ts`)
Create a new file `lib/catalog/tools/seo.ts` to hold the tool definitions:
```typescript
import type { Tool } from '@/lib/catalog/types';

export const seoTools: Tool[] = [
  {
    id: 'website-audit',
    name: 'Website Audit Suite & SEO Analyzer',
    description: 'Audit webpage technical SEO, headings, image alt attributes, Open Graph tags, accessibility, performance, and links in seconds.',
    fullDescription: 'Get a comprehensive audit of any website URL. Crawl pages to evaluate meta elements, Technical SEO parameters, schema data, headings hierarchy, image optimizations, and accessibility issues completely free.',
    categoryId: 'seo-tools',
    category: 'SEO & Website Audit Tools',
    family: 'developer',
    icon: '🔍',
    rating: 4.9,
    reviews: 0,
    available: true,
    subdomainSlug: 'website-audit',
    keywords: ['website audit tool', 'seo analyzer', 'free website seo checker', 'site-wide auditor', 'on-page seo checker'],
    howToSteps: [
      { name: 'Enter Target URL', text: 'Type or paste the target URL of the website you want to scan and click the "Start Audit" button.' },
      { name: 'Wait for Fetching & Processing', text: 'The scanner fetches the HTML payload and audits technical meta structures, heading hierarchy, asset weights, and schema tags.' },
      { name: 'Inspect Scan Results', text: 'Review your weighted score card and dive into detailed tab breakdowns for Technical, Performance, On-Page SEO, and Accessibility.' },
      { name: 'Download Audit PDF', text: 'Generate and save a local, shareable PDF summary of your site audit results.' }
    ],
    faq: [
      { question: 'Is this website scanner free to use?', answer: 'Yes, the suite requires no account or subscription and runs rule-based audits without calling paid third-party SEO indexing APIs.' },
      { question: 'Does the scanner render JavaScript single page applications (SPAs)?', answer: 'The Phase 1 crawler analyzes the static DOM payload fetched directly. If JS-hydration analysis is needed, it can be extended in future phases.' }
    ]
  }
];
```

Import and merge `seoTools` in `lib/catalog/data.ts`:
```typescript
import { seoTools } from '@/lib/catalog/tools/seo';

export const tools = [
  // ...
  ...seoTools,
];
```

### D. Component Registry Mapping
1. Register the component in `components/tools/developer/registry.tsx`:
   ```typescript
   const WebsiteAuditTool = dynamic(() => import('@/components/tools/developer/WebsiteAuditTool'));
   
   export const developerToolRenderers = {
     // ...
     'website-audit': ({ tool }) => <WebsiteAuditTool tool={tool} />,
   };
   ```
2. Create standard schema metadata in `lib/catalog/manifests/website-audit.manifest.ts` and import it into `lib/catalog/manifests/registry.ts`.
3. Add category intro and FAQs to `lib/catalog/category-seo.ts` under the `'seo-tools'` key.

---

## 3. Crawler API Logic (`app/api/audit/route.ts`)

A Next.js serverless route handler is required to fetch and scan the target URL. 

### Dependencies
Install `cheerio` to perform rapid, server-side jQuery-like HTML querying:
```bash
npm install cheerio
```

### Route Design
```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import * as cheerio from 'cheerio';

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    if (!url) return NextResponse.json({ error: 'URL is required' }, { status: 400 });

    // 1. Fetch HTML (Spoofing standard desktop agent)
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      next: { revalidate: 0 } // Bypass caches
    });

    if (!res.ok) {
      return NextResponse.json({ error: `Failed to fetch target URL (HTTP ${res.status})` }, { status: 502 });
    }

    const html = await res.text();
    const $ = cheerio.load(html);

    // 2. Perform Audit Modules
    const results = {
      technical: checkTechnicalSEO($, url),
      onPage: checkOnPageSEO($),
      performance: checkPerformance($, html.length),
      security: checkSecurity(res.headers),
      accessibility: checkAccessibility($),
      schema: checkSchema($),
    };

    return NextResponse.json(results);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

---

## 4. Audit Scoring Framework

Audited items are compiled into an overall score between 0 and 100 based on standard weighted categories:

| Audit Module | Weight | Core Checked Items |
| :--- | :---: | :--- |
| **Technical SEO** | 20% | HTTPS protocol check, Canonical link presence, robots.txt accessibility, favicon validity |
| **On-Page SEO** | 20% | Meta title (length 50–60 chars), description (120–160 chars), H1 presence & uniqueness, viewport settings |
| **Performance** | 15% | Page payload weight (HTML size), script tags count, external stylesheets, font counts, lazy loaded images |
| **Security** | 10% | Security headers (HSTS, CSP, X-Frame-Options, X-Content-Type-Options) |
| **Accessibility** | 10% | Missing image alt attributes, element color contrast hints, HTML lang declaration |
| **Content Quality**| 15% | Body word count, heading count, estimated reading time, meta tags duplicates |
| **Social & Schema**| 10% | Open Graph completeness (`og:title`, `og:image`, `og:description`), JSON-LD structure count |

---

## 5. Development Strategy (Phased Rollout)

1. **Phase 1: Single-Page MVP**
   * HTML Fetch engine with Cheerio.
   * Simple UI input + dashboard showing overall score gauge + checklists for each audit module.
   * Client-side PDF print option.
2. **Phase 2: Deep Link Crawler**
   * Extend backend crawler to follow same-domain links up to 20-50 pages using standard concurrent workers.
   * Report duplicate meta parameters and broken link mappings.
3. **Phase 3: AI Recommendations & Checklist**
   * Integrate a local API call to Gemini model passing the audit summary JSON.
   * Return prioritised action-oriented checklists, optimized title rewrites, and custom FAQs.
