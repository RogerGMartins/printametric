# wall-art-layouts

[Plan](../plans/wall-art-layouts.md) · [Evidence](../qa/wall-art-layouts.md)

T1–T6 integrated under revised capacity limits. No guaranteed 4,000-part throughput. Original gates below describe their recorded revision.

## Ordered implementation tasks

Build owns integration and all listed code/tests for this plan. This explicitly
reassigns the draft's QA test-file ownership; no delegation is requested.

| Task / depends on | Files and responsibility | Acceptance / completion check |
| --- | --- | --- |
| T1 — contracts / approved plan, core baseline | `model/{definition,parameters-v2,validation-v2,migrate-v1,random}.ts`; retain existing v1 modules; extend `design-file.ts`, versioned budget dispatch; `tests/wall-art-layouts.test.mjs`, `tests/wall-art-contracts.test.mjs`, `tests/support/wall-art-layout-cases.mjs`; owning specs below | AC-1/2/5/7: exact schemas, old-file reproduction, explicit atomic upgrade/cancel, vectors, every field/enum N/B/I/E inventory, pre-CAD sentinels. Freeze any unresolved geometry fixture rules before T2 implementation. |
| T2 — planar geometry / T1 | `geometry/layouts/{outlines,square,hexagonal,triangular,irregular,radial,clip,contours}.ts`, `geometry/layout-metadata.ts`; extend layout tests | AC-1–5/7: full 4×5 matrix and both boundary values, native curved trims, guard/lattice oracles, deterministic components, area/span thresholds and all-removed errors. Review canonical default/boundary contour fixtures. |
| T3 — solids and large-format qualification / T2 | `geometry/{generate-v2,engraving,glyphs,clearance}.ts`; `shared/export/{step,stl,three-mf}.ts`, bounded policy in shared types; `scripts/qualify-wall-art-layouts.mjs`; independent format tests | AC-4–8: numbering/arrow native cuts, all-family STEP/STL/3MF round trips, 512 then 4000 limits, every real family maximum, calibrated retained/export memory, curved face inspection and repeated STEP retirement. Stop on failed requested tier before UI integration. |
| T4 — accepted state and export consent / T3 | `geometry/{worker,protocol}.ts`, `editor/{worker-client,state,useWallArt}.ts`, `tests/wall-art-worker.test.mjs` | AC-4/5/7–9: v1/v2 dispatch, timeout per version, exclusion-set acknowledgment, pinned export and stale rejection, upgrade/original-byte retention, failed/cancelled/stale actions cannot enable export. |
| T5 — controls and numbered lookup / T4 | `editor/{WallArtControls,WallArtPreview,WallArtPlan,PartLookup}.tsx`, `src/app/App.tsx`, `src/styles.css`, tool/app copy as needed; `tests/browser/wall-art-layouts.spec.ts` | AC-3–7/9: all shortcuts/enums independently selected, inactive conditions, invalid text and closed-panel recovery, mark/map-only lookup, acknowledgment, upgrade cancel/confirm, keyboard/narrow/zoom/both-theme screenshots. Preserve generic Workspace boundary. |
| T6 — integrated evidence and docs / T5 | `playwright.config.ts`, coverage inventory, qualification script, documentation paths below | AC-1–9: new browser file runs in both projects; full shared gate Windows/Linux; headed integrated-GPU timing, Firefox correctness, offline slicer, explicit evidence for every acceptance ID and every option. User reviews screenshots and glyph fixtures. |

No dependency installation or kernel upgrade is planned. First verify the pinned
APIs for planar offsets, affine top contours, boolean cuts and resource disposal.
If a missing binding or a new geometry library is needed, stop for dependency,
license and plan review rather than substituting an approximate algorithm.
