# ToolVines

Free tools for PDFs, photos, money, study and code, at [toolvines.com](https://toolvines.com). Most tools do all the work in the visitor's own browser, so files are not uploaded.

Built with Next.js 16, React 19, TypeScript and Tailwind CSS 4. Production is a static site on AWS (S3 and CloudFront) with a small Hono API on Lambda.

## Run it on your computer

You need Node.js 22.13 or newer and pnpm 9.

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

The site works without any keys. AI tools need AWS Bedrock access, `GEMINI_API_KEY` or `GROQ_API_KEY`; without one they say that AI is not available.

## Commands

```bash
pnpm typecheck        # TypeScript
pnpm lint             # ESLint, no warnings allowed
pnpm test             # unit tests
pnpm test:e2e         # browser tests (Playwright)
pnpm validate-tools   # every tool has a catalogue entry, manifest and renderer
pnpm validate-seo     # titles and descriptions
pnpm audit-tools      # tool health
pnpm audit-seo        # sitemap, robots and canonical addresses
pnpm smoke-routes     # page metadata
pnpm build            # production build
pnpm create-tool -- --id=my-tool --name="My Tool" --family=utility
```

## Where things are

| Folder | What is in it |
| --- | --- |
| `app/` | Pages and local API routes |
| `components/tools/` | The tools themselves, by family |
| `lib/catalog/` | Tool names, descriptions, categories, aliases and retired tools |
| `lib/` | Calculations, file processing, SEO and API handlers |
| `services/api/` | The Lambda API |
| `infra/` | AWS setup (CDK) and the CloudFront edge function |
| `apps/mobile/` | Android app |
| `integrations/` | Browser extension and ChatGPT app |

## Releases

1. Open a pull request to `dev`. `pipeline.yml` runs all checks.
2. Merge `dev` into `main` with a reviewed pull request.
3. `deploy-aws.yml` checks again and deploys. Never push to `main` directly.

## More to read

- [Adding or changing a tool](docs/TOOLS.md)
- [Contributing](CONTRIBUTING.md)
- [Hosting and architecture](docs/DEPLOYMENT_AND_TECHNICAL_ARCHITECTURE.md)
- [Extension, mobile and ChatGPT releases](docs/TOOLVINES_INTEGRATIONS.md)
- [Brand](docs/rebrand/BRAND.md)
- [Security](docs/SERVER_SECURITY_HARDENING.md)

## License

Private project of NeelStack Solutions Private Limited.
