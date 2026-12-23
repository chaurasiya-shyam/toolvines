# ToolVines — Deployment & Technical Architecture Specification

> **Last Updated:** December 22, 2026 (`dev` working tree, including AdSense Readiness, `/admin` Analytics + Ratings/Comments, Live Blog Studio & NeelStack Books)
> **Owner:** NeelStack Solutions Private Limited (`support@neelstack.com`)
> **Primary Domain:** `https://toolvines.com` (+ canonical subdomains `pdf.`, `image.`, `developer.`, `finance.`, `space.`, `image-resizer.toolvines.com`)

---

## 1. Executive Summary

ToolVines is engineered as a **Hybrid Static-First + Edge-Routed Serverless Platform** on AWS:

1. **Client-Side First (343 Registered Tools, 15 Categories):** Heavy compute tools (PDF merge/split/encrypt, image compression/resizing, OCR, QR codes, 3D viewers, maps, calculators, developer formatters) execute directly inside the visitor's browser via HTML5 Canvas, WebAssembly, and Web Workers. No user files are uploaded to servers for client-side tools.
2. **Pre-Rendered Static Edge Hosting:** `next build --webpack` (`NEXT_OUTPUT_EXPORT=true`) compiles **1,547 static pages** (`out/`) deployed to a private Amazon S3 bucket served globally over Amazon CloudFront (`HTTP/2 & HTTP/3`).
3. **Edge-Driven Subdomains & Canonical Redirects:** A CloudFront KeyValueStore (**399 routing keys**) and lightweight CloudFront Functions (`JS 2.0`) execute subdomain rewrites, canonical 301/308 redirects, and security headers at the CDN edge with zero compute cost.
4. **Unified Serverless API (`tv-api` Lambda):** A single **Hono** application running on **AWS Lambda (Node.js 22 ARM64, Response Streaming)** handles AI requests, external data proxies, feedback/error alerts, tool ratings/comments, first-party analytics, owner `/admin` APIs, and dynamic SSR blog rendering.
5. **Single-Table Serverless State (`tv-ai-state` DynamoDB):** One on-demand DynamoDB table (`PAY_PER_REQUEST`, TTL-enabled) powers AI response caching, multi-layer rate/cost caps, tool engagement stats, aggregated daily traffic metrics, dynamic blogs, and the NeelStack Books catalog—with **zero full-table `Scan` operations**.

---

## 2. End-to-End Architecture Diagram

```mermaid
flowchart TD
    User["Visitors, Googlebot, Bingbot & AI Agents"] --> DNS["DNS (GoDaddy / Cloudflare DNS + us-east-1 ACM *.toolvines.com)"]
    DNS --> CF["Amazon CloudFront Distribution (HTTP/2 & HTTP/3, PRICE_CLASS_ALL)"]

    subgraph EdgeLogic["CloudFront Edge Layer"]
        VR["tv-viewer-request Function + EdgeRouterKvs (399 keys)"]
        BVR["tv-blog-viewer-request Function"]
        VRES["tv-viewer-response Function + ResponseHeadersPolicy (CSP / HSTS / CORS)"]
    end

    CF -->|"Default HTML/JS/CSS/WASM/JSON, /embed/*, /blog/*.txt"| VR
    VR --> S3["Private S3 Static Bucket (OAC, Versioned, KMS/S3-Managed)"]

    CF -->|"/api/*, /blog, /blog/*, /sitemaps/blog (injects x-tv-viewer-host & x-tv-origin-secret)"| BVR
    BVR --> LFN["AWS Lambda tv-api (Node 22 ARM64, 1024 MB, 60s, RESPONSE_STREAM)"]
    CF -->|"Responses pass headers & X-Robots-Tag checks"| VRES

    subgraph Backend["AWS Backend Services (ap-south-1)"]
        LFN --> DDB["DynamoDB tv-ai-state (PK: pk STRING, TTL: expiresAt)"]
        LFN --> BR["Amazon Bedrock (Nova Micro / Lite / Pro + Claude Haiku 4.5 + Guardrail v1)"]
        LFN --> SNS["Amazon SNS tv-ops-alerts -> support@neelstack.com"]
        SSM["SSM Parameter Store (/toolvines/prod/*)"] -.->|"Secrets injected via CDK deploy"| LFN
        BUD["AWS Budgets (Gross Cost Daily & Monthly Alerts)"] -.->|"Alerts"| SNS
    end

    LFN --> EXT["Public Data Feeds (REST Countries, WorldBank, NASA APOD, RocketLaunch, WhoIs/Geo, Nominatim)"]
    GH["GitHub Actions (OIDC Deploy)"] -->|"pnpm build:aws -> CDK Deploy + S3 Sync + CloudFront /* Invalidation + IndexNow"| CF
```

---

## 3. Deployed Services & Infrastructure Inventory

### 3.1 IaC Stacks (`infra/`)

Two AWS CDK TypeScript stacks (`aws-cdk-lib ^2.177.0`) provisioned in **`ap-south-1` (Mumbai)** with TLS certificate in **`us-east-1` (CloudFront requirement)**:

| Stack | AWS Resource | Purpose & Exact Configuration | Source |
|---|---|---|---|
| **ToolVinesBackendStack** | DynamoDB `tv-ai-state` | Single-table store (`pk` STRING, `PAY_PER_REQUEST`, TTL `expiresAt`, `RemovalPolicy.RETAIN`, **PITR enabled**) | [backend-stack.ts](file:///d:/NeelStack/toolvines/infra/lib/backend-stack.ts) |
| **ToolVinesBackendStack** | Bedrock Guardrail `tv-prod-guardrail` | Content safety (`HATE`, `VIOLENCE`, `SEXUAL` HIGH; `INSULTS`, `MISCONDUCT` MEDIUM; `PROMPT_ATTACK` HIGH input) + immutable Version | [backend-stack.ts](file:///d:/NeelStack/toolvines/infra/lib/backend-stack.ts) |
| **ToolVinesBackendStack** | Lambda Function `tv-api` | `NODEJS_22_X`, `ARM_64`, `1024 MB`, `60s` timeout, **default `reservedConcurrentExecutions: 30`** (`TV_API_RESERVED_CONCURRENCY`), Lambda Function URL (`AuthType.NONE`, `RESPONSE_STREAM`), Log Group retention `1 month` | [backend-stack.ts](file:///d:/NeelStack/toolvines/infra/lib/backend-stack.ts) |
| **ToolVinesBackendStack** | CloudWatch Alarms | `tv-api-errors-high` (`>5/5m`), `tv-api-throttles` (`>0/5m`), `tv-api-duration-p95-high` (`>15s` for 2×5m), `tv-ai-state-throttles` (Read+Write `>0/5m`) → SNS `tv-ops-alerts` | [backend-stack.ts](file:///d:/NeelStack/toolvines/infra/lib/backend-stack.ts) |
| **ToolVinesBackendStack** | SNS Topic `tv-ops-alerts` | Email subscription (`support@neelstack.com`) for bug reports, feature requests, and actionable server/API errors | [backend-stack.ts](file:///d:/NeelStack/toolvines/infra/lib/backend-stack.ts) |
| **ToolVinesBackendStack** | SSM Parameters | Stores config & secrets under `/toolvines/prod/origin-verify-secret`, `/toolvines/prod/admin-analytics-secret`, `/toolvines/prod/dynamodb-ai-table`, `/toolvines/prod/bedrock-guardrail-id`, `/toolvines/prod/api-function-url`, `/toolvines/prod/ops-alerts-topic-arn` | [backend-stack.ts](file:///d:/NeelStack/toolvines/infra/lib/backend-stack.ts), [deploy-aws.mjs](file:///d:/NeelStack/toolvines/scripts/deploy-aws.mjs) |
| **ToolVinesBackendStack** | AWS Budgets | Tracks **gross spend** (`includeCredit: false`): Daily budget alert (80% & 100% of `$14`/day default) and Monthly budget alert (80% actual & 100% forecasted of `$360`/mo default) | [backend-stack.ts](file:///d:/NeelStack/toolvines/infra/lib/backend-stack.ts), [toolvines.ts](file:///d:/NeelStack/toolvines/infra/bin/toolvines.ts) |
| **ToolVinesEdgeStack** | S3 Bucket `StaticSiteBucket` | Private (`BLOCK_ALL`), OAC-only, S3-managed encryption, versioned (`30d` noncurrent expiry), `RemovalPolicy.RETAIN` | [edge-stack.ts](file:///d:/NeelStack/toolvines/infra/lib/edge-stack.ts) |
| **ToolVinesEdgeStack** | CloudFront KeyValueStore `EdgeRouterKvs` | Holds **399** edge lookup entries (`sub:*`, `subredir:*`, `r301:*`) generated from catalog | [generate-edge-maps.ts](file:///d:/NeelStack/toolvines/scripts/generate-edge-maps.ts) |
| **ToolVinesEdgeStack** | CloudFront Functions (`JS 2.0`) | `tv-viewer-request`, `tv-blog-viewer-request`, `tv-viewer-response` | [infra/edge/](file:///d:/NeelStack/toolvines/infra/edge) |
| **ToolVinesEdgeStack** | Response Headers Policies | `HtmlSecurityHeaders` (`frame-ancestors 'self'`, AdSense + Analytics CSP) & `EmbedSecurityHeaders` (`frame-ancestors *`, ad scripts omitted) | [edge-stack.ts](file:///d:/NeelStack/toolvines/infra/lib/edge-stack.ts) |
| **ToolVinesEdgeStack** | CloudFront Distribution | `toolvines.com` & `*.toolvines.com` via `us-east-1` ACM cert; custom `404`/`403` -> `/404.html` (`404` status, 5m TTL) | [edge-stack.ts](file:///d:/NeelStack/toolvines/infra/lib/edge-stack.ts) |

---

## 4. CloudFront Cache Behaviors & Routing Rules

CloudFront evaluates behaviors cleanly before hitting origin:

| Path Pattern | Origin | Caching Policy | Edge Functions & Policy | Why |
|---|---|---|---|---|
| `/api/*` | `apiOrigin` (`tv-api` Lambda URL) | `CACHING_DISABLED` | `ALL_VIEWER_EXCEPT_HOST_HEADER`, injects `x-tv-origin-secret` | API calls, AI SSE streaming, cookies (`tv_ai_sid`, `tv_vid`, `tv_admin`), telemetry |
| `/blog/*.txt` | `s3Origin` (S3) | `CACHING_OPTIMIZED` | Redirect HTTPS | Serves Next.js 16 static RSC payload files for prebuilt blog links without breaking client router |
| `/blog` & `/blog/*` | `apiOrigin` (`tv-api` Lambda URL) | `BlogShortEdgeCachePolicy` (`30s` default, `60s` max, keyed by `x-tv-viewer-host`) | `tv-blog-viewer-request`, `tv-viewer-response`, `HtmlSecurityHeaders` | Instant live updates (`s-maxage=30, stale-while-revalidate=120`) while absorbing viral traffic bursts |
| `/sitemaps/blog` | `apiOrigin` (`tv-api` Lambda URL) | `BlogSitemapCachePolicy` (`5m` edge cache) | `ALL_VIEWER_EXCEPT_HOST_HEADER` | Live XML sitemap including newly created dynamic blog slugs |
| `/embed/*` | `s3Origin` (S3) | `CACHING_OPTIMIZED` | `tv-viewer-request`, `tv-viewer-response`, `EmbedSecurityHeaders` | Embeddable tool widgets (`frame-ancestors *`, ads strictly excluded) |
| `/_next/static/*`, `/libs/*`, `/fonts/*`, `/icons/*` | `s3Origin` (S3) | `CACHING_OPTIMIZED` | `max-age=31536000, immutable` | Fingerprinted assets, self-hosted WASM/libs |
| Default (`*`) | `s3Origin` (S3) | `CACHING_OPTIMIZED` | `tv-viewer-request`, `tv-viewer-response`, `HtmlSecurityHeaders` | All 343 tools, categories, SEO intent pages, `/admin`, legal pages, `ads.txt`, static sitemaps |

> **Note on `/blog` vs `/blog-title-generator`:** CloudFront matches exact `/blog` and `/blog/*` ONLY. The interactive tool route `/blog-title-generator` falls cleanly into Default behavior on S3.

---

## 5. Application & API Modules (`services/api` + `lib/`)

The Hono app ([services/api/src/app.ts](file:///d:/NeelStack/toolvines/services/api/src/app.ts)) and Next.js App Router (`app/api/**/route.ts`) share the exact same pure Web-Standard handlers under `lib/server/handlers/`:

### 5.1 Endpoint Inventory

| Area | Route(s) | Auth / Security | Persistence / Integration | Handler |
|---|---|---|---|---|
| **Health** | `GET /api/health` | `x-tv-origin-secret` | Reports Bedrock/DynamoDB readiness | [app.ts](file:///d:/NeelStack/toolvines/services/api/src/app.ts) |
| **AI Tools** | `GET /api/ai/status`, `POST /api/ai/process`, `POST /api/ai/stream` | Origin/Referer + HMAC Cookie `tv_ai_sid` + Burst & Daily Quotas + Global USD Cap + Bedrock Guardrail | DynamoDB cache (`24h`), Bedrock (`converse` / `converseStream`), Heuristic fallback | [ai.ts](file:///d:/NeelStack/toolvines/lib/server/handlers/ai.ts), [orchestrator.ts](file:///d:/NeelStack/toolvines/lib/ai/orchestrator.ts) |
| **Data Proxies** | `GET /api/countries`, `/api/worldbank`, `/api/space-apod`, `/api/space/launches`, `/api/satellite-data`, `/api/geocoding/reverse`, `/api/network/geolocate` | Origin/Rate protection | DynamoDB/in-memory cache + multi-upstream fallbacks | [proxy-feeds.ts](file:///d:/NeelStack/toolvines/lib/server/handlers/proxy-feeds.ts) |
| **Dynamic OG** | `GET /api/og?title=...` | Origin verify | Pure SVG card image generation (`1200×630`) | [og.ts](file:///d:/NeelStack/toolvines/lib/server/handlers/og.ts) |
| **Feedback & Alerts** | `POST /api/feedback`, `POST /api/telemetry/error` | IP hourly throttle (`5/hr` feedback) + alert noise suppression | DynamoDB (`feedback:*`, `feedback:recent_index`), AWS SNS `tv-ops-alerts` | [webhooks.ts](file:///d:/NeelStack/toolvines/lib/server/handlers/webhooks.ts) |
| **Tool Ratings & Comments** | `GET /api/engagement`, `POST /api/engagement/vote`, `POST /api/engagement/comment` | Origin verify + HMAC voter cookie `tv_vid` + spam link/HTML filter + IP throttles | Atomic DynamoDB counters (`likes`, `dislikes`, `star_sum`, `star_count`) + comments JSON | [engagement.ts](file:///d:/NeelStack/toolvines/lib/server/handlers/engagement.ts) |
| **Analytics Beacon** | `POST /api/analytics/collect` | Origin verify + Bot UA skip + `120/min` IP limit | Single `UpdateItem ADD` per event on `analytics:day:YYYY-MM-DD` (90d TTL) | [analytics.ts](file:///d:/NeelStack/toolvines/lib/server/handlers/analytics.ts) |
| **Admin Auth & Overview** | `GET /api/admin/session`, `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/overview`, `POST /api/admin/comments/moderate` | `ADMIN_ANALYTICS_SECRET` + `10 attempts/15m` login throttle + HttpOnly HMAC `tv_admin` cookie (`7d`) | Batched read (`BatchGetItem`) of daily metrics, tool ratings/views/completions, AI budget, feedback, comments | [admin.ts](file:///d:/NeelStack/toolvines/lib/server/handlers/admin.ts) |
| **Blog & Books CMS** | `GET /api/blog/posts`, `GET /api/blog/posts/:slug`, `GET/POST /api/admin/blog/posts`, `GET/DELETE /api/admin/blog/posts/:slug`, `POST /api/admin/blog/books`, `DELETE /api/admin/blog/books/:id` | Admin routes require `tv_admin` cookie (`timingSafeEqual` login); HTML sanitizer | Seeded from [lib/blog-posts.ts](file:///d:/NeelStack/toolvines/lib/blog-posts.ts) + overrides/custom posts & books in DynamoDB (10y TTL) + optional IndexNow ping | [blog.ts](file:///d:/NeelStack/toolvines/lib/server/handlers/blog.ts), [store.ts](file:///d:/NeelStack/toolvines/lib/blog/store.ts) |
| **Blog SSR & Sitemap** | `GET /blog`, `GET /blog/:slug`, `GET /sitemaps/blog` | `x-tv-origin-secret` + host `noindex` check on preview origins | Renders live DynamoDB posts + NeelStack Books + AdSense + GA4/Clarity + Tailwind CSS | [ssr-renderer.ts](file:///d:/NeelStack/toolvines/lib/blog/ssr-renderer.ts) |

---

## 6. AI System & Hard Cost-Protection Stack

AI requests flow through a deterministic 5-stage protection funnel before invoking Amazon Bedrock:

1. **Origin & Session Validation:** Rejects non-ToolVines cross-site POSTs ([http-security.ts](file:///d:/NeelStack/toolvines/lib/ai/http-security.ts)) and binds callers to an HttpOnly HMAC-signed `tv_ai_sid` cookie + IP + `/24` subnet key ([rate-limiter-service.ts](file:///d:/NeelStack/toolvines/lib/ai/rate-limiter-service.ts)).
2. **Per-User & Subnet Quotas:** Default **5 req/min** burst limit, **20 req/day** per user/IP, and **100 req/day** subnet ceiling (unless caller passes BYOK key).
3. **24h Semantic Response Cache:** Repeated normalized `(tool + tier + options + prompt)` hashes serve straight from DynamoDB (`ai_cache:*`) at `$0` Bedrock cost.
4. **Atomic Daily Global Spend Cap ([cost-guard.ts](file:///d:/NeelStack/toolvines/lib/ai/cost-guard.ts)):**
   * Defaults to **`$12.00/day`** (`AI_GLOBAL_DAILY_USD_CAP`) and **`8,000 req/day`** (`AI_GLOBAL_DAILY_REQ_CAP`).
   * Reserves estimated worst-case micro-USD **atomically before inference** using DynamoDB `ConditionExpression` (`reqCount <= :maxBefore`) and reconciles actual input/output token spend immediately after completion (releasing reservation on failure).
   * When the daily pool is full, users receive a polite recovery message (`COMMUNITY_DAILY_POOL_FULL_MESSAGE`) with automatic fallback to offline heuristics or optional BYOK.
5. **Model Tier Routing & Fallbacks ([task-specs.ts](file:///d:/NeelStack/toolvines/lib/ai/task-specs.ts), [bedrock-provider.ts](file:///d:/NeelStack/toolvines/lib/ai/providers/bedrock-provider.ts)):**
   * `micro`: `apac.amazon.nova-micro-v1:0` -> fallback `apac.amazon.nova-lite-v1:0`
   * `lite`: `apac.amazon.nova-lite-v1:0` -> fallback `in.anthropic.claude-haiku-4-5-20251001-v1:0`
   * `haiku`: `in.anthropic.claude-haiku-4-5-20251001-v1:0` -> fallback `apac.amazon.nova-pro-v1:0`
   * Final safety net: deterministic browser/server heuristic engine (`generateHeuristicFallback`).

---

## 7. DynamoDB Single-Table Data Model (`tv-ai-state`)

All operational state shares one table (`pk` STRING, TTL attribute `expiresAt`):

| Key (`pk`) Pattern | Content Type | Atomic Operation | TTL | Purpose |
|---|---|---|---|---|
| `ai_cache:<sha256>` | JSON (gzip if >150KB) | `GetItem` / `PutItem` | 24 hours | AI response deduplication |
| `ai_global_usd:<YYYY-MM-DD>` | Number (`reqCount` µUSD) | Conditional `UpdateItem` | Midnight UTC + 1h | Hard daily spend ceiling |
| `ai_global_reqs:<YYYY-MM-DD>` | Number (`reqCount`) | Conditional `UpdateItem` | Midnight UTC + 1h | Hard daily AI request cap |
| `analytics:day:<YYYY-MM-DD>` | Multi-attr numeric counters (`metric__pageviews`, `metric__completions`, `ch__*`, `ref__*`, `utm__*`, `cc__*`, `host__*`, `dev__*`, `tool_view__*`, `tool_comp__*`) | `UpdateItem ADD #c0 :v0 ...` | 90 days | Zero-race daily traffic & source analytics read via `BatchGetItem` |
| `engagement:cnt:<toolId>:{likes,dislikes,star_sum,star_count}` | Number (`reqCount`) | `UpdateItem ADD +/-delta` (floor 0) | 5 years | Tool ratings & helpful counts |
| `engagement:vote:<toolId>:<voterHash>` | JSON `{reaction, stars}` | `GetItem` / `PutItem` | 365 days | Prevents duplicate votes; supports changing/untoggling vote |
| `engagement:comments:<toolId>` & `engagement:recent_comments` | JSON arrays (max 50/tool, 100 global) | `GetItem` / `PutItem` | 5 years | Tool comments & `/admin` moderation queue |
| `engagement:tool_index` | JSON array of active tool IDs | `GetItem` / `PutItem` | 5 years | Enables `BatchGetItem` leaderboard without table scan |
| `feedback:<id>` & `feedback:recent_index` | JSON (max 50 recent summaries) | `GetItem` / `PutItem` | 365 days | Feedback archive & `/admin` ticket list |
| `blog:index`, `blog:post:<slug>`, `blog:books` | JSON objects/arrays | `GetItem` / `PutItem` / `BatchGetItem` | 10 years | Dynamic blog articles, overrides of built-in posts, & NeelStack Books |
| `rate_limit:*`, `admin:login_rl:*`, `fb_limit:*` | Number (`reqCount`) | `UpdateItem ADD` | 60s–24h | Per-IP / cookie / subnet rate limits |

---

## 8. Monetization (Google AdSense) & Analytics Readiness

* **Zero-Clutter Config ([lib/ads/config.ts](file:///d:/NeelStack/toolvines/lib/ads/config.ts)):** Controlled strictly via GitHub Repository Variables (`vars.NEXT_PUBLIC_ADS_ENABLED`, `vars.NEXT_PUBLIC_ADSENSE_CLIENT_ID`, and `NEXT_PUBLIC_ADSENSE_SLOT_*`). Until approved & enabled, zero placeholder ad containers render (`CLS = 0`).
* **Strict Excluded Routes:** Never loads AdSense scripts or units on `/embed/*`, `/admin`, `/dashboard`, legal/policy routes, or `404` pages.
* **Subdomain Coverage:** Verification applies at root `toolvines.com` (`<meta name="google-adsense-account">`, `public/ads.txt`, `adsbygoogle.js`) and covers `*.toolvines.com` once approved.
* **Owner Access Control (`/admin`):**
  * Protected by `noindex, nofollow` in both Next metadata ([app/admin/page.tsx](file:///d:/NeelStack/toolvines/app/admin/page.tsx)) and CloudFront `tv-viewer-response` ([viewer-response.js](file:///d:/NeelStack/toolvines/infra/edge/viewer-response.js)), plus `Disallow: /admin/` in [app/robots.ts](file:///d:/NeelStack/toolvines/app/robots.ts).
  * Login verifies against SSM `/toolvines/prod/admin-analytics-secret` using constant-time HMAC verification.

---

## 9. CI/CD Build & AWS Deployment Pipeline

### 9.1 PR Verification Gate ([.github/workflows/pipeline.yml](file:///d:/NeelStack/toolvines/.github/workflows/pipeline.yml))
Triggers on PRs to `main` or `dev`:
`typecheck` → `lint (--max-warnings=0)` → `validate-tools` → `vitest run` (`test`) → `audit-tools` → `audit-seo` → `smoke-routes` → `next build` → `seo-render-smoke` → Playwright E2E (`test:e2e`).

### 9.2 AWS Production Deployment ([.github/workflows/deploy-aws.yml](file:///d:/NeelStack/toolvines/.github/workflows/deploy-aws.yml) + [scripts/build-aws-static.mjs](file:///d:/NeelStack/toolvines/scripts/build-aws-static.mjs) + [scripts/deploy-aws.mjs](file:///d:/NeelStack/toolvines/scripts/deploy-aws.mjs))
Triggers on push to `main` (uses GitHub OIDC role `secrets.AWS_DEPLOY_ROLE_ARN`, zero static IAM keys):

1. **Pre-flight & KVS Map:** `tsc --noEmit` (with API routes restored) → `generate-edge-maps.ts` (`infra/generated/kvs-seed.json`).
2. **Static Export (`out/`):** Parks server-only `app/api` and `proxy.ts` temporarily, runs `next build --webpack` (`NEXT_OUTPUT_EXPORT=true`), restores parked files in `finally`.
3. **Lambda Bundle ([services/api/build.mjs](file:///d:/NeelStack/toolvines/services/api/build.mjs)):** Extracts compiled Tailwind CSS stylesheet paths from `out/blog.html` via `__TV_BLOG_ASSETS__` and bundles `services/api/src/lambda.ts` → `services/api/dist/index.mjs` using `esbuild` (`node22`, `esm`).
4. **SSM Secrets & ACM Resolution:** Reads or provisions `/toolvines/prod/origin-verify-secret` and `/toolvines/prod/admin-analytics-secret`; resolves `ISSUED` `us-east-1` ACM cert for `toolvines.com` & `*.toolvines.com`.
5. **CDK Stack Deploy:** Deploys `ToolVinesBackendStack` and `ToolVinesEdgeStack`, then updates `ALLOWED_AI_HOSTS` with the staging CloudFront domain.
6. **Three-Pass S3 Sync (`--delete`):**
   * Pass A (`_next/static`, `libs`, `fonts`, `icons`, excluding `*.wasm`): `max-age=31536000, immutable`
   * Pass B (HTML/JSON/txt/root assets): `max-age=0, s-maxage=86400, must-revalidate`
   * Pass C (`.wasm`, `.xml`, extensionless `sitemaps/*`, `.webmanifest`): explicit `Content-Type` + cache headers.
7. **Cache Purge & Search Notification:** Retries CloudFront `/*` invalidation (`4` attempts on transient `503`), then executes `pnpm indexnow --both-hosts`.

---

## 10. Current Trade-Offs & Architecture Review Notes

For architectural review, here are the deliberate trade-offs in the current setup where refinements can be discussed:

1. **Live Blog Caching (Applied — `30s` Edge Cache):** `/blog` and `/blog/*` now use `BlogShortEdgeCachePolicy` (`defaultTtl: 30s`, `maxTtl: 60s`, keyed by `x-tv-viewer-host`) with `public, max-age=0, s-maxage=30, stale-while-revalidate=120`, and `/sitemaps/blog` caches for `5m`—keeping edits near-instant while protecting Lambda during viral spikes.
2. **Viewer Country Accuracy in First-Party Analytics:** CloudFront's managed `ALL_VIEWER_EXCEPT_HOST_HEADER` does not attach `CloudFront-Viewer-Country` by default, and `OriginRequestHeaderBehavior.all(...)` cannot be used without forwarding the viewer `Host` header (which breaks Lambda Function URLs). `/api/analytics/collect` reads `CloudFront-Viewer-Country` when present and cleanly falls back to browser timezone/locale hints (`Intl.DateTimeFormat` + `navigator.language`).
3. **DynamoDB Backups & Alarms (Applied):** Point-in-Time Recovery (`PITR`) is now **enabled** on `tv-ai-state`, Lambda `tv-api` defaults to `reservedConcurrentExecutions: 30`, and 4 CloudWatch Alarms (`tv-api-errors-high`, `tv-api-throttles`, `tv-api-duration-p95-high`, `tv-ai-state-throttles`) notify `tv-ops-alerts`.
4. **Optional CloudFront WAF (`TV_WAF_WEB_ACL_ARN`):** `ToolVinesEdgeStack` accepts an optional `wafWebAclArn` (`us-east-1` `CLOUDFRONT`-scoped WebACL). You can attach either a dedicated WAF ACL or enable a CloudFront Flat-Rate plan with bundled WAF without changing stack code.
5. **CSP `'unsafe-inline'` / `'unsafe-eval'`:** Retained in `HtmlSecurityHeaders` for Next inline boot scripts, AdSense, Clarity, and client-side tool compatibility (`Konva`/inline code editors).
6. **Tech Stack Staging Parity (`dev.toolvines.com`):** Currently production deploys directly from `main`; `pipeline.yml` validates PRs against `dev`/`main` before merge.
