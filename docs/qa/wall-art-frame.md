# Frame evaluation — 2026-12-23

[Tasks](../tasks/wall-art-frame.md) · [Contract](../specs/wall-art-frame.md). Windows working tree based on `7ecdb7d`.

- `npm.cmd run check:awake` passed on Windows: 223 Node and 108 browser tests (`artifacts/frame-gate.log`).
- AC-1–6/10: `node --test tests/wall-art-frame.test.mjs` passed 12 tests. These include contour and ledge volumes, boss and seat cuts, invalid hardware, thin ribs, native clipping, grid limits (256/257 tiles and 81 conflicts), elevated rim checks and portable data.
- AC-4/7–9: `tests/browser/wall-art-frame.spec.ts` passed in development at 320 CSS px. Corrected missing hardware by disabling holes. Read downloads under `artifacts/frame-browser/` with `tests/support/layout-step-reader.mjs`, STLLoader and unpacked 3MF XML (`artifacts/frame-reader.mjs`). One frame solid: X/Y −60 to 60, Z −3.8 to 3 mm in each format. Two coupon objects: X −90 to 0 and 0 to 90, Y ±50, same Z. OrcaSlicer `--arrange 0 --export-stl` imported both 3MF files and produced one and two STL files respectively.
- AC-9/10: headed production Chromium, `artifacts/frame-zoom.mjs`, 200 mm square, 10 mm plinth, no points or screws. Cold share to accepted design 11.60 s. At genuine 200% zoom, keyboard Apply changed plate thickness to 4 mm in 5.72 s. Document width and client width both 626 CSS px. These measurements are fixture-specific.

- AC-9: repeated at 200% zoom (10.14 s cold, 6.83 s warm). Cancelled a change from 4 to 5 mm during generation. Saved design JSON matched the accepted file byte for byte. This checks cancellation during a frame edit, not a specific native operation.

On `4bf9d3b`, [CI](https://github.com/RogerGMartins/printametric/actions/runs/51446225543) passed Ubuntu. Windows finished within the job limit but missed 30-second development browser deadlines (105/108, then 106/108). Run one Playwright worker on Windows CI to isolate CAD startups.

Both Windows and Ubuntu passed on [feature 21569bd](https://github.com/RogerGMartins/printametric/actions/runs/51458925961) and [main ae16d12](https://github.com/RogerGMartins/printametric/actions/runs/51462691171). This closes the CAD evaluation delivery check.

No hardware print, adhesive, carrier, fastener, substrate, load, touch or assistive technology qualification. No frame-inclusive print kit.
