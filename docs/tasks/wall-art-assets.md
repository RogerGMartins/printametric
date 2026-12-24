# Wall art 09 — Imported asset tasks

[Plan revision 1](../plans/wall-art-assets.md) · [Spec](../specs/wall-art-assets.md). Approved 2026-12-24. IDs use WA-ASSET. Tool paths relative to `src/tools/wall-art/`.

| ID | Depends | Coverage | Owned paths and completion checks | Status |
|---|---|---|---|---|
| A1 | Approval | ST-1–3 AC-1/4/5/7/9 | model/, assets/, package manifests and notices — freeze v1 vectors, worker budgets, reader limits, 7/6 validation, explicit migration and legacy bytes | done |
| A2 | A1 | ST-1 AC-1–3/9 | assets/svg — test every shape, command, transform, topology, resize, parse limit and no-fetch/no-execution rejection | done |
| A3 | A1 | ST-2 AC-4/5/9 | assets/image — test signatures, orientations, grid bytes, crop, alpha, corrupt and oversized inputs, timeout and disposal | done |
| A4 | A2,A3 | ST-1/2 AC-1/4/6/9 | geometry/, layouts/, editor/design-client.ts — native holes, rejected lofts, image relief, palette reuse, frame and independent STEP/STL/3MF checks | done |
| A5 | A4 | ST-3 AC-7 | model/, projects/, kit/, editor/project-files.ts — offline re-edit, undo, backups, gallery, complete link or file, kit and atomic failure | done |
| A6 | A5 | ST-1–3 AC-5/6/8 | editor/, src/styles.css — local picker, crop preview, numeric controls, accept, cancel, replace, remove and recovery in both themes | done |
| A7 | A6 | ST-1–3 AC-1–9 | tests/wall-art-assets.test.mjs, tests/browser/wall-art-assets.spec.ts, playwright.config.ts, scripts/ — integrate focused cases from A1–6, verify 320 px, real 200% zoom, resource runs and full gate | done |
| A8 | A7 | All | README.md, docs/ — update product, architecture, guides, roadmap, QA, indexes and measured limits | done |

[Focused checks and measured limits](../qa/wall-art-assets.md)
