# surface-assembly

Historical checkpoint only. Use [current contracts](../README.md) for implementation.

### R3 progress — continuous identification and final-solid handoff

After publishing the verified family/center checkpoint to PR #22 at `8cb24af`,
all four Ubuntu/Windows PR/push CI checks passed. The user requested continued R3
work, then requested updating PR #22 with the verified identification checkpoint
below and continuing the phase. Full P2 and production integration remain gated.

The isolated `identifyFootprintCandidate` adapter joins the native footprint builder
to the existing plinth/bare identification routes. It first translates a source
clone into the area-centroid frame used by the existing glyph search. It then
returns the identified solid and glyph coordinates to the selected shape-anchor
frame. Stable ID, map number, source metadata and world translation are preserved.
The returned mesh callback references the final cut solid, so canonical preview,
STL and 3MF cannot accidentally use the source callback's uncut geometry. STEP uses
that same final native solid. The caller must establish material validity first;
this adapter does not certify arbitrary input solids.

Seven real ellipse/radial continuous-family fixtures each cover these outcomes:

- Minimum relief 20 mm / amplitude 3 mm: engraved, with both native and canonical
  volumes reduced by the cuts and native STEP/independent STL checks passing.
- Minimum relief 1.3 mm / amplitude 0.1 mm: valid bare geometry with a proven
  residual-floor failure. Both marks are omitted; Map-only ID, source identity,
  native volume and the canonical mesh are retained.
- Minimum relief 0.5 mm / amplitude 0.1 mm: vertical material checks reject before
  identification. This is not converted to Map-only ID.

These selected parts use top ratio 0.8, curvature 2.2 and explicit provisional C2
for Spiral. The seven-family run passes in 48.7 seconds; each fresh worker retains
its 30-second deadline. Engraved/Map-only operation counts are 25/19, under 4,096.
Log: `artifacts/phase03-r3-continuous-identification.log`.

A separate L-shaped source has an outside area centroid and an inscribed-circle
shape anchor. The test reconstructs every four-digit glyph and arrow cutter from
the returned identification coordinates and checks that those regions are absent
from the final solid. Both plinth states pass. Injected native cut failure propagates
and retains source bytes. Log: `artifacts/phase03-r3-identification-anchor.log`.

Representative engraved and Map-only continuous Spiral exports pass native and
independent STEP readers and 3MF import/STL re-export in OrcaSlicer:

| State | Independent STEP triangles / relative volume error | Slicer STL triangles / relative volume error |
| --- | ---: | ---: |
| Engraved | 26,970 / 0.000078069 | 2,488 / 0.000327704 |
| Map-only | 30,948 / 0.000344323 | 20,406 / 0.000730704 |

The independent reader initially exceeded the unchanged 0.1% volume allowance on
the thin Map-only piece (0.001054898). Refining its diagnostic chord tolerance from
0.02 to 0.005 mm resolved that reader error. Canonical meshing and its 100,000-triangle
limit are unchanged; the independent reader retains its separate 500,000 ceiling.
No collapsed triangles were removed from these two reader meshes. Both slicer
output files pass closed-mesh, winding, volume, millimeter and placement checks.
Its existing exclude-triangles message is not treated as success evidence by itself.
The artifact script uses portable diagnostic names and records the original stable
IDs separately. Evidence is under
`artifacts/wall-art-shape-surface/continuous-identified-exports/`; logs are
`phase03-r3-identified-{export,readers,readers-diagnostic,readers-refined,slicer}.log`
under `artifacts/`. No physical print is claimed.

The first local full-gate attempt hit an existing Spiral fixture's 30-second timeout
and then the outer command's 20-minute limit. Its interrupted child processes
reported pipe/test failures; that run is not a pass. The isolated Spiral check
then passed without source changes. Logs: `artifacts/phase03-r3-identified-check.log`
and `artifacts/phase03-r3-identified-gate-timeout-repro.log`. The subsequent complete
`npm run check:awake` passed scaffold validation, both typechecks, the production
build, **166 Node tests** in 673.5 seconds and **70 browser tests** in 2.7 minutes.
Log: `artifacts/phase03-r3-identified-final-check.log`. Only the outer command allowance
was extended; fixture deadlines, geometry limits and CI configuration are unchanged.
`git diff --check` passed. No new runtime changes followed this gate.

General parameter/fragment material coverage, combined error accounting, family/mode assembly views and
retained-design qualification remain before P2. Architecture, product/roadmap and
README need no change for this isolated adapter; the spec and development diagnostics
are updated here.

### R3 progress — native assemblies and volume reference

After the user requested publication of the identification checkpoint and continued
work, PR #22 was updated to `584b646`. This subsequent slice remains local until
another publication is requested. It does not approve P2 or production dispatch.

The assembly qualifier accepts already material-checked, identified native parts.
It checks identities and finite placements before native work, copies solids to
their actual world positions, uses native bounding boxes for broad-phase selection
and checks full-solid distances for the remaining pairs. No v2 taper hull is reused.
The diagnostic retains at most 32 parts in one heap; shared aggregate triangle,
canonical-byte and pair-operation guards remain in place. Canonical byte counts
are not a measurement of native or GPU peak memory. Results return only after all
parts and clearances pass, and source ownership remains with the caller.

Two seven-part, 100×100 mm radial/ellipse Wave assemblies cover engraved and valid
Map-only outcomes. Both require ten native pair checks, with minimum checked
distance about 2.499986 mm. An overlap and a 0.8 mm gap reject; a 0.82 mm gap passes.
The earlier native sources and canonical digest remain unchanged through failed
placement/material attempts and generation of the thin replacement. STEP retains
seven valid solids; streamed STL/3MF retain the final canonical meshes, identities,
millimeters and placements. Native STEP bounds are compared with native bounds,
not with the chord-limited mesh's sampled extrema.

This exposed an inaccurate reference in checkpoint mesh qualification. The thin
center part's non-adaptive native volume was 1817.062859 mm³, while adaptive native
integration reports 1812.139284 mm³. Refining the mesh against the former reference
could never meet 0.1% and eventually exceeded the triangle budget. At the existing
0.01 mm chord setting, the mesh has 14,966 triangles and relative volume error
0.000147237 against the adaptive value. Independent area/boundary field integration
and the exact side-profile integral verify that value without using fitted CAD
poles or mesh volume as the oracle.

The shared checkpoint validator now requests adaptive native integration at 1e-9,
rejects nonfinite/nonpositive or unresolved references and includes reported
integration uncertainty in the unchanged 0.1% comparison. STEP regressions use the
same measurement precision. Shape construction, 0.05 mm/5° mesh ceilings, refinement
steps and the 100,000-triangle part limit are unchanged. Existing invalid-linear
Spiral rejection and C2 narrow/broad readers still pass; canonical counts remain
79,126 and 98,886 for those retained cases. Failed reference/bounds diagnostics are
retained under `artifacts/phase03-r3-native-assembly*.log` and
`artifacts/phase03-r3-thin-center-volume.log`.

Targeted assembly/reference and prior boundary regressions passed six tests in
64.4 seconds. Log: `artifacts/phase03-r3-adaptive-volume-oracles.log`. The engraved
assembly has 18,264 triangles / 328,920 canonical bytes; the thin Map-only assembly
has 139,010 triangles / 2,502,348 canonical bytes.

Both assembled STEP files pass native validation and an independent CAD reader for
all seven parts. Independent tessellation at 0.005 mm produces 89,808 / 124,108 total
triangles, with maximum per-part relative volume errors 0.000129225 / 0.000961921.
The independent reader retains its separate 500,000-triangle diagnostic ceiling;
canonical parts still obey 100,000. OrcaSlicer imports each streamed 3MF and re-exports
seven STL files with `--arrange 0`. All fourteen actual files pass closed-mesh,
winding, positive-volume and millimeter/world-placement checks. Triangle totals
remain 18,264 / 139,010; maximum per-part volume errors are 0.000855792 / 0.000932577.
Its existing exclude-triangles log message is not treated as export evidence: the
output files are checked. No physical print is claimed.

Reports and models are under `artifacts/wall-art-shape-surface/assembly/`, including
`generation.json`, `step-readers.json` and `slicer-readers.json`. The local evidence
script is `artifacts/qualify-surface-assembly.mjs`; logs are
`artifacts/phase03-r3-assembly-{export,readers,slicer}.log`.

Full `npm run check:awake` passed scaffold validation, both typechecks, production
build, **168 Node tests** (359.6 seconds) and **70 browser tests** (2.0 minutes).
Log: `artifacts/phase03-r3-assembly-check.log`. `git diff --check` passed. The published
`584b646` also has all four Ubuntu/Windows PR/push CI checks passing; this subsequent
assembly/reference slice remains local and uncommitted.

These are small retained-native fixtures, not browser memory or full-tier editing
qualification. General material/fragment coverage, combined construction-error
accounting, complete family/mode assembly views and browser retention remain before
P2. Architecture, product/roadmap and README need no change for this isolated slice.

### PR review — fractional side-profile endpoint

On 2026-11-10 the user requested continued implementation and fixes for PR comments.
PR #22 has one unresolved review finding:
[fractional exponents below two](https://github.com/RogerGMartins/printametric/pull/22#discussion_r4472184870).
The reported `fitPowerProfile(1.5, 100)` failure reproduced before editing. Every
leftmost refinement interval evaluated the infinite second derivative of `t^p` at
zero, so even arbitrarily loose requests rejected for `1 < p < 2`.

The shared profile fitter now bounds the polynomial's second derivative separately
from the power function's convex tangent remainder on that interval. The latter
reaches its maximum at an endpoint and remains finite. Other intervals and powers
keep the existing residual calculation. Degree choices, eight refinement levels,
physical error allowances and native/mesh limits are unchanged. A genuinely tight
fit can still reject; this does not qualify every curvature/taper combination.

Numerical regressions cover 1.01, 1.1, 1.5, 1.9 and 1.99, both profile strategies,
uniform and near-zero samples, endpoint identity and tight-allowance rejection.
Native regressions exercise the rectangle, native-footprint planar and continuous
builders at `(curvature, top ratio)` values `(1.1, 1)`, `(1.5, 0.99)` and `(1.99, 0.8)`.
All nine solids pass the independent analytic volume and canonical mesh checks;
the three 1.5-curvature solids also pass native STEP round trips.

The focused numerical/native suites passed nine tests in 6.8 seconds. Log:
`artifacts/phase03-r3-fractional-profile.log`. A representative 1.5-curvature export
passes 3MF slicer import and actual STL re-export validation: 36 triangles, relative
native-volume error 0.000141008, with millimeter scale and world placement preserved.
Local evidence: `artifacts/wall-art-shape-surface/fractional-profile/` and
`artifacts/phase03-r3-fractional-slicer.log`. No physical print is claimed.

Full `npm run check:awake` passed scaffold validation, both typechecks, production
build, **170 Node tests and 70 browser tests**. Node took 590.6 seconds; browser
tests took 2.2 minutes. Log: `artifacts/phase03-r3-fractional-check.log`.
`git diff --check` passed. No runtime or test change followed that gate.
This fix and the preceding assembly work remain local; the GitHub thread is not
marked resolved before publication. No architecture, product, roadmap or README
change is needed for this bounded correction. Full P2 remains incomplete.

### P2 review package — ready for the required decision

The user requested continuing without another partial checkpoint handoff. The
approved P0–P2 investigation now has the complete fixed comparison package below.
**P2 acceptance is pending.** This does not authorize P3–P7, production v3 dispatch,
publication or a claim that every valid parameter combination is supported.

#### Open these files

- Main review sheet: `artifacts/wall-art-shape-surface/review-2026-11-10T08-59-15.362Z/index.html`.
  It links matched front/side/isometric views, exact parameter/bounds manifests and
  native STEP/STL/3MF for every successful fixture. The invalid case shows its error.
- Starter comparison: the same directory's `starters.png`; family overview:
  `overview.png`. These images render actual exported canonical arrays.
- Machine evidence: `report.json`, `readers.json`, `browser-readers.json` and
  `slicer-readers.json` in that directory. The three source starter directories are
  recorded in `report.json`, alongside their copied review files.
- Retained-design browser evidence:
  `artifacts/wall-art-shape-surface/browser-2026-11-10T09-23-30.741Z/report.json`
  and `retained-preview.png`.

Generated evidence remains ignored. Reproduction commands are in
[development.md](native-review.md#p2-native-review-package); no artifact is needed
for the portable regressions or application build.

#### Deliverable evidence

| P2 requirement | Result |
| --- | --- |
| 500×500 mm, 100-part starter; curvature 1 / 2.2 / 4 | Three complete native assemblies, same remaining parameters; front/side/isometric views and all three exports. |
| All seven families and top modes | 35 family/mode assemblies: stepped, continuous, blend 0.5, planar and narrow-top. Broad modes use ratio 0.8; narrow uses 0.12. |
| Scale, rotation, curved/nonconvex and material cases | Wide/tall rotated Wave, a seven-part curved radial assembly, an explicitly asserted sloping plane, no-plinth engraved/Map-only assemblies, and one required invalid-bare rejection. |
| Shared native/export sources and independent readers | 41 valid small assemblies / 181 parts, plus three starters / 300 parts. Two STEP readers, STL, browser 3MF and actual slicer STL checks pass; all 481 slicer placements are retained. |
| Work, timing, memory and retention | Fixed-job counters/reservations, native/mesh budgets and conditional error ledgers; real accepted/candidate native heaps, canonical copies and `WallArtPreview` allocations retained during the browser sequence below. |

The 42-case matrix contains 41 successes and one expected rejection. Maximum
generation/export wall time was 39.0 seconds; sampled Node RSS peaked at
704,327,680 bytes. Maximum counted native-construction constructors were 301 per
job; maximum reserved field evaluations were 1,572,864. The reservation covers
two moment requests plus one top sampler per part. Constructor counts do not
measure every internal kernel step and do not replace P3 runtime scheduling.

Current 100-part starter runs, including native exports and the error ledger:

| Curvature | Canonical triangles | Generation/export | Sampled process RSS |
| --- | ---: | ---: | ---: |
| 1 | 12,528 | 53.7 s | 561,065,984 bytes |
| 2.2 | 106,288 | 38.9 s | 591,020,032 bytes |
| 4 | 105,008 | 32.5 s | 577,662,976 bytes |

All remain below the existing 120-second, 2 GB and aggregate triangle limits.
Each starter reserves/counts 103,332 diagnostic operations. The three source paths
end in `09-16-20.526Z`, `09-17-14.546Z` and `09-17-53.638Z` respectively. The
ordinary 2.5 mm square-footprint gap and contained homothetic sections retain the
clearance margin; curved review assemblies also use actual native-solid distances.
This is fixed-fixture evidence, not a throughput guarantee for arbitrary designs.

#### Error contract presented for approval

`shape-surface-error-ledger.mjs` separately reports analytic field/integration or
plane-height error, side-profile position error, contour approximation, and boundary
reduction amplified by the inverse top ratio. It then reports the maximum native
face/edge/vertex tolerance and exact-method BRep consistency. The largest combined
conditional value in the 181-part matrix is **0.000330909 mm**, below the proposed
0.001 mm allowance. Starter maxima are approximately 0.000000162 / 0.000195638 /
0.000000162 mm for profiles 1 / 2.2 / 4.

**This sum is conditional on the native kernel's numerical contract.** Stored
topology tolerances and exact-method consistency are not an independent global
distance proof for Boolean intersection/trim/sewing. Reports explicitly retain
`formalKernelErrorProof: false`; no sampled image or volume agreement is presented
as such a proof. Analytic approximation certificates, independent readers, material
checks and volume/placement tests supply separate evidence. The user must accept
this engineering contract or request a stronger native-error investigation before
the final construction contract is frozen. No tolerance or triangle budget was
increased to obtain these results.

The fixed fixtures also retain the existing finite-number/range/work validation,
native/mesh validity, minimum-material and clearance checks. They do not establish
complete parameter/fragment coverage. P3/P6 must retain bounded rejection and add
the production runtime's complete-version, archive, material and capacity checks.

#### Browser retention and exports

The local profile uses Windows x64 build 10.0.26200, Intel Core Ultra 9 185H
(22 logical processors), 33,752,997,888 bytes installed RAM and Node 26.12.1.
The unchanged Playwright 1.64.1 installation selects Chromium 156.0.8078.4
(revision 1248); native dependencies are Replicad 1.2.0 and
replicad-opencascadejs 1.1.0. `environment.json` in the review directory records
these values after qualification on the same machine, not a separate performance run.

The minified fixture initially exposed reliance on a native wrapper's constructor
display name. All four affected isolated native builders now use `instanceof Shell`.
A portable renamed-class regression reproduces the issue without changing the
native closed-shell checks. The failed browser report remains available.

The final headed Chromium sequence retained the accepted native worker, canonical
buffers and actual preview while rejecting invalid bare material, cancelling another
candidate, building a replacement and exporting it:

| Measurement | Result |
| --- | ---: |
| Initial curved Wave assembly | 7 parts, 18,214 triangles, 11.42 s including render |
| Replacement continuous Spiral | 4 parts, 324,754 triangles, 32.77 s including render |
| Cancellation acknowledgment | 4.46 ms |
| Invalid/cancelled candidate preserves accepted digest | Passed |
| Sampled Chromium processes + controller peak | 1,569,140,736 bytes / 2,000,000,000 limit |
| Revision-pinned STEP / STL / 3MF downloads | 1,769,564 / 16,237,784 / 6,359,560 bytes |

The 46 roughly one-second memory samples can double-count shared process pages and
cannot establish an exact transient peak. Accepted and candidate native heaps,
canonical/renderer copies and export allocations are real; the full application
shell and 512/4,000-part qualification remain P3/P6 work. Independent browser 3MF
checks confirm the downloaded replacement's four placements. Browser/server/worker
cleanup runs on both success and failure; no hardware print was started.

#### Verification and decision

This package supplies checkpoint evidence, not full application acceptance:

| Acceptance IDs | P2 evidence and remaining scope |
| --- | --- |
| WA-SHAPE-AC-1/2/3 | Seven-family fields, physical-scale examples and five top-mode views; final visual/numerical approval remains required. |
| WA-SHAPE-AC-4 | Three complete 100-part native starters and reimports; approve curvature 2.2 and the displayed scale. |
| WA-SHAPE-AC-5/6 | Engraved, Map-only and rejected bare fixtures; final-solid STEP/STL/3MF and all 481 reader/slicer placements. General material coverage and production revision handling remain later work. |
| WA-SHAPE-AC-8 | Bounded fixed jobs and actual retained native/renderer/export measurements; full application and capacity attempts remain P3/P6 work. |
| WA-SHAPE-AC-11 | Pure independent-seed validation/reproducibility checks; editor and saved-file acceptance remain later work. |
| WA-SHAPE-AC-7/9/10 | Production controls, confirmed upgrades and v3 save/load are deferred to P3–P7; this checkpoint does not mark them passed. |

Fixed-matrix native/mesh readers, all 481 browser 3MF placements, all 481 actual
slicer outputs, the three starter reader runs, and the retained-design browser
sequence pass. Logs: `artifacts/phase03-p2-review-final-matrix.log`,
`phase03-p2-review-final-readers.log`, `phase03-p2-review-complete-views.log`,
`phase03-p2-complete-slicer.log`, `phase03-p2-starters-ledger-readers.log` and
`phase03-p2-browser-final.log`.

The final full `npm run check:awake` passes scaffold validation, both typechecks,
the production build, **172 Node tests and 70 browser tests**. Node tests took
647.2 seconds; browser tests took 2.6 minutes. Output:
`artifacts/phase03-p2-complete-recheck.log`. `git diff --check` passes.

The preceding full run had 169 Node passes, one failed outline fixture and two
cancelled Spiral fixtures at their existing 30-second deadlines; it did not reach
the browser stage. All three cases passed unchanged in a focused reproduction,
then the complete rerun passed without code, timeout or budget changes. Preserve
`artifacts/phase03-p2-complete-check.log` and
`artifacts/phase03-p2-timeout-reproduction.log`; the intermittent slowdown's cause
was not established by this run. The earlier standby diagnosis does not establish
the cause of these failures.

Required user decisions before P3:

1. Keep provisional starter curvature **2.2**, with the displayed 1–4 scale, or
   choose a different result from the actual native starter views.
2. Accept the seven displayed fields/top modes and **C2 Spiral center** as the final
   direction, or identify visual changes. The saved/default field remains unchanged
   until the approved production version is implemented.
3. Accept the conditional native-kernel error contract and demonstrated bounded
   construction, or request stronger qualification. Confirm continuation to P3–P7
   only after these decisions are recorded in the spec and plan.

The sole actionable PR review finding (fractional curvature below two) is fixed
and regression-tested locally. Its GitHub thread stays open until publication.
All work since PR head `584b646` remains local; this review package is not a merge,
deployment, physical-print claim or implicit phase-03 production release.
