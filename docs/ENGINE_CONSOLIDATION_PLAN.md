# Engine Consolidation Plan

## Scope
This document identifies future opportunities to consolidate tool implementations into reusable family engines without changing current production behavior.

## PDF Engine
Potential consolidation targets:
- shared file queue handling
- PDF validation and limits
- page-range parsing
- merge/extract result packaging

Observed duplication/opportunity:
- PDF route and renderer wiring are consistent and suitable for a shared engine contract.

Migration complexity:
- Medium

Expected benefits:
- reduced repeated state handling
- easier addition of split/rotate/reorder tools
- more consistent error handling and analytics

## Image Engine
Potential consolidation targets:
- file dropzone behavior
- image validation
- resize/compress processing hooks
- result summary mapping
- preset and workflow assistant handoff

Observed duplication/opportunity:
- image tools already share workflowConfig and result callback conventions.

Migration complexity:
- Medium

Expected benefits:
- faster rollout of KB-targeted and dimension-targeted tools
- consistent performance controls
- reduced UI duplication

## Document Engine
Potential consolidation targets:
- text input sanitation
- output copy/export workflows
- summary metrics panels

Observed duplication/opportunity:
- document tools share text-centric processing and could standardize output framing.

Migration complexity:
- Low to Medium

Expected benefits:
- easier rollout of case conversion, dedupe, cleanup, and analysis tools

## Calculator Engine
Potential consolidation targets:
- field validation patterns
- normalized numeric/date input state
- formula evaluation adapters
- result presentation cards

Observed duplication/opportunity:
- calculators fit a common input/compute/result lifecycle.

Migration complexity:
- Low

Expected benefits:
- fast addition of new calculators with consistent UX and validation

## Utility Engine
Potential consolidation targets:
- transform input/output shell
- copy/download actions
- error/status patterns

Observed duplication/opportunity:
- formatter/encoder/converter tools map well to a shared utility transformer shell.

Migration complexity:
- Low to Medium

Expected benefits:
- simplified implementation for future developer utilities
- easier analytics and SEO consistency

## Recommended Migration Order
1. Calculator Engine
2. Utility Engine
3. Document Engine
4. Image Engine
5. PDF Engine

## Constraints
- Do not change existing tool IDs.
- Preserve canonical routes.
- Migrate behind validation and build gates.
- Keep renderer API stable during engine adoption.
