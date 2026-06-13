# ToolVines

ToolVines is a Next.js 16 application for browser-based tools across image, PDF, document, AI, calculator, and utility workflows.

## Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS v4
- ESLint

## Runtime Requirements

- Node.js 20.11.0 or higher
- npm 10+

## Local Development

```bash
npm install
npm run dev
```

App runs at:

- http://localhost:3000

## Scripts

```bash
npm run dev        # start local dev server
npm run typecheck  # run TypeScript checks
npm run lint       # run ESLint with zero warnings allowed
npm run build      # create production build
npm run start      # start production server
npm run check      # typecheck + lint + build
```

## CI/CD Setup (Already Configured)

Configured workflow:

- .github/workflows/pipeline.yml

Behavior:

1. CI on pull_request and push to main
2. Runs typecheck, lint, and production build
3. CD deploys to Vercel automatically on push to main only after CI passes

### Deployment Trigger

- Merge/push to main triggers deployment automatically.
- Pull requests run CI only (no production deploy).

### Manual Trigger

- You can run the pipeline manually using workflow_dispatch from the Actions tab.

## Deployment Checklist

- npm ci succeeds in a clean environment
- npm run check passes locally
- Required deployment secrets are configured in GitHub
- main is protected with required status checks
- Production domain and HTTPS are configured in Vercel

## License

Internal project for ToolVines platform.
