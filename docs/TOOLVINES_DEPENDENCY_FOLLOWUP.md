# Existing website dependency audit — release follow-up

Snapshot: 28 December 2026, root `pnpm-lock.yaml` re-audited on dev `17823839b56a1855d370f3e91d89585bd7d3adea` (548 production dependencies). This reproduces the original main-based audit on the current dev lockfile. `pnpm audit --prod` reported **34 advisories** (2 critical, 17 high, 12 moderate, 3 low). This is not 34 distinct packages or proof that the website is exploitable. The isolated MCP service was re-audited separately on its frozen lockfile (93 production dependencies): no known vulnerabilities; Zod remains pinned to 4.6.6. The root lockfile is intentionally unchanged in the feature PR; a broad dependency migration requires its own full regression cycle, rather than silently coupling it to a new feature release.

## Priority 0 — critical advisories

| Package / locked version | Report | Suggested patched target | Notes |
| --- | --- | --- | --- |
| `@sentry/nextjs` 10.63.0 | [GHSA-mchm-gjx6-7h55](https://github.com/advisories/GHSA-mchm-gjx6-7h55), tunnel-route middleware bypass | 10.75.2+ | No `tunnelRoute` configured in checked source; verify deployed configuration and upgrade within 10.x. |
| `cross-spawn` 7.0.6 via `@react-three/drei`/`cross-env` | [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), Windows batch command injection; related [high advisory](https://github.com/advisories/GHSA-w3gc-668g-rf8f) | 7.1.1+ | Assess developer/build execution path, update compatible parent or limited pnpm override, verify Windows scripts. |

## Priority 1 — root high and moderate advisories

| Locked package | Audit target | Change strategy |
| --- | --- | --- |
| `zod` 3.25.76 | [4.6.6+](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) | Major-version migration; test AI request validation and catalog schemas, including constrained arrays, malformed and oversized input. |
| `fast-uri` 3.1.3 | [3.1.9+](https://github.com/advisories/GHSA-w74x-v6f9-j3xg) | Same-major patch through parent dependency; host parsing matters in transitive validation. |
| `brace-expansion` 5.0.7 | [5.0.12+](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr) | Scope override to affected 5.x, do not force unrelated old-major consumers to 5.x. |
| `browserslist` 4.28.4 | [4.28.7+](https://github.com/advisories/GHSA-c83g-rgw3-j3cx) | Compatible dependency refresh. |
| `source-map-js` 1.2.1 | [1.2.2+](https://github.com/advisories/GHSA-68fv-2mgg-jv7q) | Refresh affected version only. |
| `fflate` 0.6.10 | [0.6.11+](https://github.com/advisories/GHSA-px8p-9vwx-vf98) | Update compatible old-minor path, preserve unrelated 0.8.x consumers. |
| `baseline-browser-mapping` 2.10.42 | [2.11.0+](https://github.com/advisories/GHSA-w5vr-8v7q-w6rv) | Compatible refresh. |
| `minimatch` 10.2.5 | [11.0.8+](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Major-version dependency chain migration; do not blindly override all older versions. |
| `glob` 13.0.6 | [13.0.7+](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4), overlapping [14.0.6+](https://github.com/advisories/GHSA-qxr8-q827-836c) | Resolve compatible parent versions and test glob behavior; major updates can break build tools. |
| `terser` 5.48.0 | [5.51.3+](https://github.com/advisories/GHSA-6jpm-p5cq-9q44) | Same-major refresh; validate rendered build. |
| `semver` 6.3.1 | [6.3.2+](https://github.com/advisories/GHSA-rfgr-cjwv-66j6) | Update affected old-major path only. |
| `hono` 4.13.23 | [4.13.26+](https://github.com/advisories/GHSA-fchq-xxfc-3c5m) | Low severity, update compatible server adapter and test AWS ingress. |

The current dev audit traces glob, minimatch, brace-expansion, fast-uri and terser through Sentry’s bundler/webpack chain. Upgrade Sentry within its supported 10.x line first, re-audit, and only then consider narrowly scoped compatible residual overrides. Avoid forcing incompatible major versions. These are the advisories observed in a point-in-time registry audit; re-run before relying on version recommendations. Verify package availability, ranges, release notes, actual lock resolution, security advisory applicability and Node 22 compatibility. No public exploit testing or production edits were performed.

## Suggested acceptance criteria for the dependency PR

- Lockfile updates limited to reviewed dependencies. Audit before/after, no new high or critical findings and explicit rationale for any residual advisory, no blanket suppression.
- Full typecheck, lint, unit suite, all catalog/SEO/route audits and production build with exact output. Re-run the highest-risk server middleware, AI request boundary, PDF/image, and Windows build tests. CI must pass.
- Validate actual live hosting configuration through an authorized staging environment, including rate limiting and sensitive-data logging. Only release on owner approval.
