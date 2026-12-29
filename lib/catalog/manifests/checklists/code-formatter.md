# Demo Formatter Integration Checklist

- [ ] Confirm metadata quality in lib/catalog/tools family module
- [ ] Implement production logic in components/tools/.../CodeFormatter.tsx
- [ ] Verify manifest tuning in lib/catalog/manifests/code-formatter.manifest.ts
- [ ] Validate renderer behavior in components/tool-interface.tsx
- [ ] Verify /tools/code-formatter route metadata and canonical tags
- [ ] Run npm run validate-tools
- [ ] Run npm run lint
- [ ] Run npm run typecheck
- [ ] Run npm run build
