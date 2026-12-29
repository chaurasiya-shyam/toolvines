# ToolVines Image Studio (ChatGPT MCP integration)

Independent service; does not modify the static Next.js website deployment. Uses the official MCP SDK, with a stateless per-request HTTP transport and bundled MCP Apps UI resource. The tools produce **a validated recipe**, never image bytes or a falsely completed output. The user then explicitly selects an ordinary non-sensitive JPEG, PNG or WebP inside the widget. The shared `lib/image-processing/browser.ts` validates encoded input, applies changes through browser raster APIs, checks actual output format/dimensions/bytes and returns a downloadable local file. No URL downloader, server file upload, OCR, account, file ID, storage or remote image processing.

## Development

From repository root, install root dependencies with the project's pinned package manager. Then:

```sh
cd integrations/chatgpt
pnpm --ignore-workspace install --frozen-lockfile
pnpm --ignore-workspace run build
pnpm --ignore-workspace test
pnpm --ignore-workspace start
# optional actual browser regression (uses repo-root Playwright and Sharp):
node tests/widget.browser.mjs
# or CHROMIUM_EXECUTABLE=/path/to/chromium node tests/widget.browser.mjs
```

The service defaults to 127.0.0.1:8787. Test MCP at http://127.0.0.1:8787/mcp using the official MCP client or Inspector, and GET /healthz for readiness. The widget is bundled into `dist/widget.html`; do not deploy the unbundled template. SDK integration tests use real HTTP and MCP discovery/calls/resource reads, malformed input, request byte cap, Origin and Host rejection. Browser regression uses synthetic colored images and verifies actual downloaded size, pixel dimensions, format, consent gating and zero HTTP requests from the widget.

## Deploy deliberately, not from the website export

Provision a distinct Node 22+ service behind HTTPS termination at the approved ToolVines hostname, e.g. a dedicated AWS service. Build from the complete repository, copy service files including `dist/widget.html` and install production dependencies from the service lockfile. Leave the existing site infrastructure unchanged.

- Set PORT, BIND_HOST (e.g. 0.0.0.0 inside a container), MCP_ALLOWED_HOSTS to the exact forwarded host(s) and port if present, MCP_ALLOWED_ORIGINS only to required trusted origins. Empty or absent Origin is accepted for server-to-server MCP; unrecognized browser origins and Host are rejected. Do not configure wildcards. Enforce request size, concurrency and rate limits at ingress and restrict direct backend exposure.
- Request bodies contain only recipe fields; do not log body, query parameters or user images. Set reverse-proxy access logs to minimum operational metadata and configure retention consistent with the actual public privacy policy.
- HTTPS host verification and product/privacy/support/terms pages require owner review. This is not yet deployed, scanned, reviewed, approved or published.
- Verify actual ChatGPT host UI (desktop/mobile): local picker, allowed download behavior, host bridge, theme, keyboard and screen-reader use. If a sandbox forbids downloading, tell the user the actual limitation and use the existing local website tool rather than transmitting the source to the server.

## Data and publication boundaries

No direct reading of files already attached to ChatGPT in this version; no `openai/fileParams`, `getFileDownloadUrl`, or server network fetch capability. This is intentional data minimization and prevents SSRF. The user's selected source is not sent to the MCP server or to ChatGPT by the widget. MCP metadata (dimensions, format, byte limit) may be sent by the host. The user's image is held only as in-memory browser objects, and object URLs are revoked on clear, change or dismissal. The no-restricted-data confirmation is a user attestation, not an automated document classifier. Do not select any restricted content. Public plugin policy explicitly prohibits processing government identifiers, payment card data, PHI and authentication secrets. General PDF and sensitive document workflows remain separate from this plugin.

## Public listing handoff

1. Deploy and verify the exact approved HTTPS endpoint, secure proxy configuration, legal URLs and service identity. Test locally first; then connect privately at https://chatgpt.com/plugins as a custom MCP server.
2. Record an actual positive/negative demo with synthetic images and test on the real host. The five positive and three negative candidate test cases are in `submission/plugin.json`; refine them against actual reviewer experience. Publish only with verification and accurate disclosures.
3. The company owner confirms publisher identity, icon and privacy/support/terms pages. Generate portable ZIP only after actual endpoint/demo URLs exist:
   `MCP_PUBLIC_URL=https://mcp.toolvines.com/mcp MCP_DEMO_URL=https://your-approved-recording-url node build-submission.mjs`.
   Example values are illustrative, not deployed. The script includes the real ToolVines icon and excludes app source, dependencies, test inputs and secrets; no authentication required.
4. Upload generated ZIP to https://platform.openai.com/plugins; complete domain verification challenge, automated scans, review info and any policy checks. Await approval and publish only with explicit owner authorization.

Official references: [MCP UI quickstart](https://developers.openai.com/plugins/build/app-quickstart), [Plugin packaging](https://developers.openai.com/plugins/build/plugins), [Plugin guidelines](https://developers.openai.com/plugins/plugin-guidelines), [Submission workflow](https://developers.openai.com/plugins/deploy/submission).
