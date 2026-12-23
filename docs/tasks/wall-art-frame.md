# Wall art 07 — Frame tasks

[Plan revision 1](../plans/wall-art-frame.md) · [Spec](../specs/wall-art-frame.md). Approved 2026-12-23. IDs use WA-FRAME. Source paths relative to `src/tools/wall-art/`.

| ID | Depends | Coverage | Owned paths and completion checks | Status |
|---|---|---|---|---|
| F0 | Approval | All | `.github/workflows/ci.yml` — adjust whole-job timeout only; verify both runners at delivery | active |
| F1 | Approval | ST-1/2 AC-1/4/5/6 | model/, projects/, tests/ — strict 6/5, legacy bytes, hardware, bed, migration and portable round trips | done |
| F2 | F1 | ST-1 AC-1–3/10 | geometry/, tests/wall-art-frame.test.mjs — native offsets, seats, border, openings, all layouts, thickness and collision failures | done |
| F3 | F2 | ST-1/2 AC-4/6/8 | geometry/, tests/ — seat and boss tests, bounded placement, profile restrictions, representative coupon | done |
| F4 | F3 | ST-2 AC-5/10 | geometry/, tests/ — native tiling, protected seams, transforms, height/keepouts, 256/257 and search limits | done |
| F5 | F4 | ST-2 AC-6–8/10 | geometry/, editor/, tests/ — pinned evaluation exports, independent readers, slicer, coupon and blocked kit | done |
| F6 | F5 | ST-3 AC-4/6/9 | editor/, playwright.config.ts, tests/browser/wall-art-frame.spec.ts — controls, map, keyboard, zoom, cancellation and recovery | done |
| F7 | F0,F6 | ST-1–3 AC-1–10 | README.md, docs/, tests/ — update product, roadmap, specs, architecture, guides, QA and indexes. Profile, full gate, diff review and delivery. Record physical limits separately. | active |

[Local verification](../qa/wall-art-frame.md) passed. F0 and F7 close on successful Windows and Ubuntu runs for the feature and main.
