# Demo Minifier Integration Checklist

- [ ] Confirm metadata quality in lib/catalog/tools family module
- [ ] Implement production logic in components/tools/.../CodeMinifier.tsx
- [ ] Verify manifest tuning in lib/catalog/manifests/code-minifier.manifest.ts
- [ ] Validate renderer behavior in components/tool-interface.tsx
- [ ] Verify /tools/code-minifier route metadata and canonical tags
- [ ] Run npm run validate-tools
- [ ] Run npm run lint
- [ ] Run npm run typecheck
- [ ] Run npm run build
