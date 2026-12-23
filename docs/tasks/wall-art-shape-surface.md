# wall-art-shape-surface

[Plan](../plans/wall-art-shape-surface.md) · [Evidence](../qa/wall-art-shape-surface.md)

**P0–P7 done under the approved bounded-generation contract.**
[Windows re-verification and handoff](../qa/wall-art-shape-surface.md#p6-windows-console-qualification):
190 Node and 90 browser checks passed. Use the documented separate console
for unattended verification on this host. Movement requires separate approval.

## Ordered tasks and completion checks

Paths below are relative to `src/tools/wall-art/` unless fully qualified. All tasks
include purpose/units/ownership comments and relevant documentation, not just code.

| Task / dependency | Files and responsibility | Acceptance / completion evidence |
| --- | --- | --- |
| **P0 — Checkpoint contracts** / plan approval | New `model/parameters-v3.ts`, `validation-v3.ts`, `surface-random.ts`; pure `geometry/surface-fields.ts`; tests in `tests/wall-art-shape-surface.test.mjs`; owning spec sequencing update | AC-1/2/4/10/11: exhaustive boundary/inactive validation, fixed-XY independence, phase/angle candidates, shorter-side and overflow invariants. Keep prototype definitions out of production dispatch. Pin provisional fixture IDs and numeric vector format. |
| **P1 — Small native path** / P0 | New `geometry/surface-sampling.ts`, `surface-fit.ts`, `relief-v3.ts`, `generate-v3.ts`; narrow helpers in `native-operations.ts` as required; `tests/support/` isolated native runner; `scripts/qualify-wall-art-shape-surface.mjs` and small dev-only fixture | AC-1–6/8: actual installed-kernel capability smoke, deterministic means/planes, single valid native solids, curvature comparisons, nonconvex containment, no-plinth floor checks. Explicit allocation cleanup and capped failure cases. Export sample STEP/STL/3MF through existing shared writers and independently reimport. No production UI switch. |
| **P2 — Native-CAD visual checkpoint; STOP** / P1 | Qualification script/fixture, `artifacts/wall-art-shape-surface/checkpoint/`, this plan evidence and owning spec reviewed numerical addendum | Deliver the checkpoint below. Record user's actual choices and unresolved failures. Approve final curvature, formula/construction contract and revised continuation before P3. No automatic approval from passing tests. |
| **P3 — Version, identity and archived generation** / explicit checkpoint approval | `model/{definition,design-file}.ts`, new `migrate-v3.ts`; `geometry/{batch-protocol,native-batch,batch-worker,layout-coordinator,layout-metadata,engraving,clearance}.ts`; v3 builders; `tests/wall-art-shape-surface.test.mjs` plus focused native test files | AC-1–5/8/10/11: freeze exact key lists/digests/vectors/IDs, preserve old geometry, versioned batch validation, complete partition reuse, real runtime counters and atomic rejection. All 20 outline/layout combinations covered, with curved/nonconvex cases; all seven fields, not only starter. |
| **P4 — Upgrade/export ownership** / P3 | `editor/{design-client,layout-host,layout-export,useWallArt}.ts`, `geometry/export-worker-v2.ts` (retain file name unless rename adds clarity), batch STEP route; version-race/runtime/export tests | AC-5/6/8–11: direct v1 and v2 upgrade/confirm/cancel; source bytes/provenance and live CAD retained; stale/newer edits and export races; actual format round trips, denied storage/quota, cancellation and lease release. Shared exporters stay parameter-independent. |
| **P5 — Gridline integration** / P4 | `editor/{WallArtControls,WallArtPlan,WallArtWorkspacePreview}.tsx`, `definition-drafts.ts`, `useWallArt.ts`, new Surface/Shape controls; `src/app/App.tsx`, `src/shared/workspace/Workspace.tsx`, `src/styles.css`; `tests/browser/wall-art-shape-surface.spec.ts` | AC-7/9–11: fresh v3 startup only now; approved drawer order, numeric/range/manual precision, every family and arm count, seed labels, error/no-effect notices, map-only lookup with correct revision, upgrade/save/load/download. 320 px/both themes/forced colours/genuine200% zoom and reviewed screenshots. Preserve drawer/camera and old-version journeys. |
| **P6 — Integrated qualification** / P5 | Test matrix and qualification script; browser/runtime regressions; artifacts; plan evidence | All AC-1–11/ST-1–4: `npm run check`, independent exports+slicer, complete generation/replacement/export memory/time, invalid/cancel boundaries, old-file compatibility. Record each criterion pass/fail/unverified and actual limitations. |
| **P7 — Documentation and handoff** / P6 | Paths in documentation table below | Match verified behavior, commands and status; remove misleading current-tense historical claims without deleting evidence. Review exact diff and check gate. No commit/push/PR/deployment without request. |

### P2 deliverables and explicit review gate

The first checkpoint runs before production version dispatch, full UI integration
or a final surface-construction commitment. It must include:

1. Complete **500×500 mm / 100-piece starter** with approved pitch/gap/plinth,
   heights, density and top ratio. Front, side and isometric captures must render
   the tessellation of its validated native solids, with parameter manifest and
   actual bounds. Compare curvature 1, 2.2 and 4 under otherwise identical settings.
2. All seven families as small real native assemblies; include stepped and
   continuous tops, plus broad-top blend 0/0.5/1 and a genuinely sloping planar top.
   Review narrow default tops separately so they do not hide construction defects.
3. Square/wide/tall physical-scale/rotation examples; clipped curved edges and
   nonconvex radial sectors. Show valid plinth-off, engraving-floor map-only and
   invalid bare-part cases, with errors rather than fabricated successful shapes.
4. Native STEP, STL and 3MF for comparison fixtures; independent CAD/mesh-reader
   dimensions, volume, solid count, topology, curved-face and placement checks.
   Inspect mesh exports in an available slicer. Export evidence is from the same
   final solids used in the captures, not a separate visualization algorithm.
5. Actual initialization/generation/export times, memory estimates and process
   measurements where available; sample/patch/operation/triangle counts, deviation
   checks, native calls used and cleanup evidence. A successful small fixture is
   not full-range or 512/4000-part qualification.

Put generated models/images/reports in ignored `artifacts/`; retain small parameter
and numeric reference fixtures in tests so evidence is reproducible without local
artifacts. The qualification command must fail on invalid geometry, exhausted
sampling, bad exports or budgets; a partial sheet cannot be reported as passing.

**Review asks:** approve or adjust actual starter curvature and its numeric scale;
approve the seven actual appearances and top modes; accept the demonstrated
construction/error bounds. Record failures and engineering changes separately from
visual preference. If the full starter or a required family cannot pass, stop and
revise the plan; do not silently ship stepped-only geometry, hide a family, use
faceted STEP, raise budgets or accept a concept image instead.
