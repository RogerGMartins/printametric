# Wall art 08 — Portable kit tasks

[Plan revision 1](../plans/wall-art-print-kit.md) · [Spec](../specs/wall-art-print-kit.md). Approved 2026-12-24. IDs use WA-KIT. Tool paths relative to `src/tools/wall-art/`.

| ID | Depends | Coverage | Owned paths and completion checks | Status |
|---|---|---|---|---|
| K1 | Approval | ST-1 AC-1/8 | model/frame-bed.ts, kit/, projects/ — validate profile v1, generic actions, retained limits, source identity and confirmation | done |
| K2 | K1 | ST-1 AC-2/3/8/10 | kit/, geometry/ — worker placement vectors, clearance, overhang, rotations, bounded failure and stale jobs | done |
| K3 | K2 | ST-2 AC-4/5 | geometry/, editor/layout-export.ts, src/shared/export/ — independent plate reimports for each format and 100 mm scale | done |
| K4 | K2 | ST-2 AC-6/11 | kit/, package manifests and notices — writer gate, page model, sheet, map, combined PDF, overflow and fallback checks | done |
| K5 | K3,K4 | ST-2/3 AC-5/7/8/10/11 | kit/, editor/design-client.ts — snapshot, manifest, ZIP, all 16 selections, corruption, retry, cancellation and cleanup | done |
| K6 | K5 | ST-3 AC-7/9/11 | editor/, src/app/, src/styles.css — Design, Print layout and Assembly, lookup, focus, stale and download states | done |
| K7 | K6 | ST-1–3 AC-1–11 | tests/wall-art-print-kit.test.mjs, tests/browser/wall-art-print-kit.spec.ts, playwright.config.ts, scripts/ — integrate focused tests from each task, independent readers, 320 px, real zoom, profiling and full gate | done |
| K8 | K7 | All | README.md, docs/ — product, roadmap, architecture, specs, guides, QA evidence, indexes and review limits | done |

[Verification and measured limits](../qa/wall-art-print-kit.md)

K7–8: full local gate, 100/10/20 performance fixture, preparation cancellation and production archive worker stress passed. See QA for fixture limits and manual checks.
