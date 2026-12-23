# surface-trials

Historical checkpoint only. Use [current contracts](../README.md) for implementation.

## Implementation checkpoint — native construction blocker

The user approved P0–P2 on 2026-11-03. P0 now has strict checkpoint-only parameters,
seven pure fields, an independent surface random stream and literal reference
vectors. Tests cover all numeric/inactive bounds, nonfinite inputs and arithmetic
overflow, integer controls, analytic Wave values, physical rotation/scaling,
seed independence and provisional endpoint behavior. Production dispatch still
rejects version 3. These tests do not freeze the provisional formulas or curvature.

P1 established an installed-kernel native route for **rectangular continuous-top
capability fixtures**. A fixed-grid scalar B-spline top retains physical XY
parameterization. Flanks derive from the same top boundary control points and one
shared vertical scale curve. This avoids the gaps from independently fitted faces.
Native sewing, closed-solid validation and explicit handle cleanup are exercised.
Flat fixtures match an independent analytic profile-volume integral for straight,
2.2 and 4 curvature. One curved Wave fixture passes native STEP round-trip, a second
independent CAD reader and an independent STL reader, including millimeter placement.

The current construction is **not** a general clipped-footprint generator. It has
no certified global deviation bound, area mean, constrained planar fit, plinth,
identification cuts or nonconvex containment. The full starter, 3MF/slicer checks,
actual-CAD visual review and retained application budgets remain unverified.

### Failed capability evidence

`node scripts/qualify-wall-art-shape-surface.mjs` now includes regular cells and
boundary cells by default: seven families × three locations × two top ratios ×
three curvatures = **126 fixtures**. Each uses a 47.5 mm square, continuous top,
20 mm minimum relief and 30 mm amplitude. Fixed fixture inputs and stable IDs are
in each report. The script returns nonzero on any failed fixture or watchdog.

Latest full run: **108 diagnostic passes, 18 rejections**, completed in **52.1 s**,
with **506,224,640 bytes** sampled whole-process RSS. It returned exit code **1**.
Log: `artifacts/shape-surface-native-checkpoint.log`; timestamped JSON reports live
under `artifacts/wall-art-shape-surface/checkpoint/`. This is Node-process sampling,
not an exact transient peak, browser measurement or production capacity claim.

| Region | Maximum sampled top deviation | Result against proposed 0.00025 mm top allocation |
| --- | --- | --- |
| Spiral center, ratios 0.12 / 0.8 | 0.7710 / 5.2261 mm | Reject for all three side curvatures |
| Ridges crease, ratio 0.8 at both boundary locations | 0.3851 mm | Reject for all three side curvatures |
| Dome edge, ratios 0.12 / 0.8 | 0.002923 / 0.02173 mm | Reject for all three side curvatures |

Off-grid samples can demonstrate these failures; they cannot certify a passing
fixture over its complete domain. A CAD-valid solid alone does not establish
fidelity to the intended field.

An earlier Spiral run exceeded the literal 2 GB process cap **during meshing** a
known poor fit. Stage instrumentation established this location; it was not a
demonstrated fitting-memory failure. The meshing helper now rejects excessive or
nonfinite sampled deviations before entering the mesher. Native regressions cover
all three failed regions and a mesher sentinel proves this ordering. Earlier logs
`artifacts/shape-surface-native-{boundaries,spiral-stages}.log` remain as failure
evidence. A later 84-fixture boundary-only run completed with 18 rejections and
505,196,544 bytes sampled RSS. No tolerance or budget was relaxed.

**Gate result:** P1 is incomplete and P2 has not passed. Per the explicit stop rule
above, revise the native construction before continuing; do not treat these
diagnostics as a reduced-scope visual checkpoint.

| Acceptance coverage | Evidence at this checkpoint |
| --- | --- |
| AC-1/2/11 — fields and independent seeds | Pure numeric/seed/scaling regressions pass; actual seven-family native coverage fails at the listed regions. |
| AC-3/4 — means, planes and shape | Straight/curved rectangular volume checks pass. Means, constrained planes, full starter and general native boundaries are unverified. |
| AC-5 — bare material and identification | Zero-relief/no-plinth parameter rejection passes. Native floor checks and Map-only ID behavior are unimplemented. |
| AC-6 — exports | One continuous Wave STEP passes two CAD readers and STL passes an independent reader. Full matrix, 3MF and slicer remain unverified. |
| AC-7/9/10 — UI, upgrades and files | Existing application regressions only; no v3 UI, migration or file support. Tests confirm production rejects v3. |
| AC-8 — bounded work | Diagnostic watchdog and known-bad-fit pre-mesh rejection exist; production counters, cancellation, retained designs and full phase-03 budgets remain unqualified. |

### Construction revision — approved

Keep all seven approved appearances, parameter ranges, native STEP requirements
and existing time/memory limits. Replace a smooth patch across nonsmooth regions
with a bounded piecewise native construction. On 2026-11-03 the user approved this
revision: “approved. if needed do a pr before continuing”. R1–R3 may proceed;
the complete P2 visual/contract review still gates P3–P7. A checkpoint PR preserves
the initial investigation and failed-case evidence before revised construction.

| Step | Work and owned files | Required evidence before proceeding |
| --- | --- | --- |
| R1 — Boundary-aware numerical domains | `geometry/surface-sampling.ts`, `surface-fit.ts` and focused field/native tests | Explicit Dome circle, Ridges crest/trough curves and Spiral center/join domains. Bound subdivision and error over each domain, including between samples. Preserve the current field formulas; any smoothing or visible change returns for review. |
| R2 — Shared-edge native patches | `geometry/relief-v3.ts` and isolated `tests/support/` fixture helpers | Construct and trim native patches with shared edges; assemble one solid. Put the Spiral origin on patch boundaries rather than fitting one smooth Cartesian patch across it. Count patches/control points/operations before allocation. All 18 failed fixtures must pass an independent domain-error check, solid/mesh checks and exports within the existing budgets. A finer grid alone is not proof. |
| R3 — Resume the rest of P1, then P2 | Existing P1/P2 file scopes and qualification runner | Add area means, constrained planes, actual clipped/nonconvex parts, plinth and identification floor checks. Deliver the complete starter/family/mode/export visual matrix already required above. Stop for actual visual and contract approval before P3. |

This revision deliberately establishes whether the nonsmooth fields can be built
before expanding the assembly and UI work. If a domain cannot be bounded or built
within the limits, report that exact failure rather than accepting sampled-only
accuracy, hiding a family or using a faceted STEP substitute.

### Verification of this implementation checkpoint

Targeted command:
`node --test tests/wall-art-shape-surface.test.mjs tests/wall-art-shape-native.test.mjs`
passed **12 tests** after the pre-mesh rejection fix. The deliberately failing
126-fixture qualification is separate from regression success: tests verify known
rejection and old application behavior, not completion of P1/P2.

Full `npm run check` passed on 2026-11-03: scaffold validation, both typechecks,
production build, **99 Node tests** and **70 browser tests** (2.4 minutes for the
browser suite). Output: `artifacts/phase03-implementation-check.log`. Existing
bundle-size and `node:module` externalization warnings remain; the WebGL error in
the browser log belongs to the intentional failure-recovery fixture. These passes
do not resolve the native qualification failure above. `git diff --check` also
passed. The later revision approval permits the checkpoint PR and R1–R3 work;
production integration and new dependencies remain outside that approval.

## Revised construction checkpoint — Spiral tessellation blocker

The approved R1–R3 revision improved the boundary cases but did not pass R2.
Checkpoint [PR #22](https://github.com/RogerGMartins/printametric/pull/22) initially
preserved the P0/native investigation at `f802425`. The user subsequently requested
updating that PR with the verified R1–R3 capability work below before continuing.
The full P2 acceptance gate remains separate from publication.

### Implemented investigation

- `geometry/surface-sampling.ts` separates Dome's circular join, Ridges' crest and
  trough strips, and Spiral's center/join into bounded parameter domains.
- `geometry/surface-fit.ts` uses Bernstein coefficient bounds and interpolation
  remainders instead of accepting agreement at sampled points. Position errors
  propagate through field derivative bounds. The analysis includes explicit
  floating-point allowances for elementary functions; it is not a formal proof
  of every platform's `sin`/`pow` implementation.
- The isolated native helper trims those patches against a rectangular top,
  constructs shared-boundary flanks and checks the resulting native solid.
  Boundary-curve reduction requires a whole-interval residual bound and monotone
  coordinate correspondence. Native knot-removal success alone is insufficient.
- Straight, proposed 2.2 and proposed 4 side profiles remain in the matrix.
  Top/profile component allowances remain 0.0002 mm each. Boundary reduction
  reserves at most 0.00005 mm after taper amplification. This does not establish
  the complete trimmed/assembled generator's global error certificate.
- Tessellation uses the existing 0.05 mm/5-degree starting settings and bounded
  finer attempts. Exact repeated-position, zero-area triangles at collapsed polar
  edges are removed before unchanged mesh validation. No nearby-point welding,
  nonzero-area triangle removal, hole filling or relaxed topology check is used.

Patch/control-point limits remain 256/4096, with bounded numerical work. Native
capability helpers remain under `tests/support/`; neither v3 production dispatch
nor a general clipped-part generator has been introduced.

### Measured result and diagnosis

`node scripts/qualify-wall-art-shape-surface.mjs --piecewise` completed **36** fixed
cases: **33 passed, 3 rejected**. The run took **66.8 seconds**, with sampled
whole-process Node RSS **1,223,573,504 bytes**. This is not an exact transient peak
or browser-retention measurement. All cases produced valid native solids and met
the numerical component bounds, but the following failed mesh acceptance:

| Family/location | Top ratio | Curvature | Failure |
| --- | --- | --- | --- |
| Spiral, centered at `[0, 0]` | 0.12 | 1, 2.2, 4 | Open/non-manifold/inconsistently wound mesh; finer attempts eventually exceed 100,000 triangles per part. |

The failed cases retain their original formulas. Their failure is not permission
to export the valid CAD solid while supplying an invalid preview/STL/3MF mesh.
The command exits 1 and reports `checkpointComplete: false`.

Evidence: `artifacts/shape-surface-piecewise-refined-mesh.log` and timestamped
`native-piecewise-*.json` reports under `artifacts/wall-art-shape-surface/checkpoint/`.
Earlier failed construction and meshing reports remain available.

Shared-native-edge projection, direct triangulation extraction, rectangle-corner
domain splitting and forced edge/pcurve parameter alignment did not resolve the
failure. Unreduced boundary curves exceeded the triangle budget in a narrow
straight-side probe. The final shared-edge diagnostic found 78 invalid-connectivity
edges; corresponding boundary coordinates already agreed in Float32. Maximum
projection was about 2.85e-14 mm. Therefore a rounding crack is **not an established
root cause**. Unsuccessful helper code remains only in ignored artifacts, including
`diagnose-phase03-seams.mjs` and `shape-surface-native-seams.mjs`.

### Verification and remaining gate

The targeted domain, residual-bound and native suites pass **8 tests**:

```sh
node --test tests/wall-art-surface-domains.test.mjs tests/wall-art-surface-certificates.test.mjs tests/wall-art-boundary-native.test.mjs
```

These include native STEP reimport and independent STL placement for passing
Spiral/Ridges/Dome fixtures, plus a real narrow-Spiral regression that requires
rejection despite native-solid validity. They do not claim a second independent
CAD reader, 3MF or slicer qualification for this revised construction. The earlier
two-reader Wave evidence belongs to the initial route.

Full `npm run check` passed on 2026-11-03: scaffold validation, both typechecks,
production build, **107 Node tests** and **70 browser tests** (5.4 minutes for the
browser suite). Output: `artifacts/phase03-boundary-check.log`. Regression success
includes rejection of the known invalid Spiral mesh; it does not qualify that
geometry. `git diff --check` passed.
R2 is incomplete. R3 and the full P2 visual/export checkpoint remain pending,
including means, planar fitting, clipped/nonconvex parts, plinth/identification,
the complete starter and retained-design budgets. No curvature or final surface
construction is approved by these partial results.

### Center comparison — approved

Preserve the current failing fixture and limits. Compare its existing linear
Spiral-center blend with a bounded, smoother center transition designed to remove
the angular singularity, then require native-solid, unchanged mesh, error-bound
and export checks. Include matched native views before selecting any changed
formula. This is an experimental comparison, not a claim that smoothing will
solve the unresolved meshing failure. The R1 approval explicitly requires review
before smoothing or changing a field. On 2026-11-03 the user approved this bounded
comparison and a public-behavior reference review. The existing linear field remains
the baseline; no final replacement formula is selected by this approval. No family
removal, parameter restriction, dependency upgrade or budget increase is proposed.

### Center comparison results — formula not selected

The comparison is a checkpoint-only argument, not a saved parameter or editor
option. `spiral-center.ts` keeps `linear` as the default. Inside the existing
radius `r < 0.02`, let `t=r/0.02`: baseline weight is `t`, C1 is `3t²−2t³`, and C2
is `10t³−15t⁴+6t⁵`. All become 1 outside this region. Only the central 5 mm radius
changes on a 500 mm panel. The candidates remove the corresponding center
derivative singularity; this does not prove the cause of the earlier mesh failure.
Bernstein product bounds and physical-coordinate error transport include the
changed envelope. Error allocations, 4,096 poles, 100,000 triangles, 120 seconds
and 2 GB remain fixed.

Each matrix has twelve Spiral cases: two top ratios, two locations, and side
profiles 1/2.2/4. Every command fails while any fixture fails.

| Transition | Passing cases | Remaining failure |
| --- | --- | --- |
| Linear | 9/12 | Three narrow-center meshes fail connectivity and bounded refinement. |
| Cubic C1 | 9/12 | Three narrow-center candidates fail native-solid validity. |
| Quintic C2 | 11/12 | Broad center, ratio 0.8, straight sides exceeds 100,000 triangles at the first mesh tolerance. |

C2 completed in 17.3 s with sampled whole-process RSS of 554,950,656 bytes. Its
narrow-center meshes contain 84,550 / 45,110 / 66,450 triangles; passing broad-center
curved meshes contain 96,352 / 97,352 triangles. This leaves little margin and does
not qualify arbitrary parameters or large assemblies. C1 took 11.7 s / 653,041,664
bytes. Logs: `artifacts/shape-surface-smooth-center-run.log` and
`shape-surface-smooth-c1.log`. A bounded lower-degree reconstruction did not resolve
the broad failure and was reverted; retain `shape-surface-smooth-c2-bounded-degree.log`.

#### Native views and exports

`artifacts/shape-surface-comparison/native-center-comparison.png` shows matched
actual-CAD views, with `viewer.html`, fixed-parameter JSON and manifests beside it.
It compares linear/C2 at both top ratios and curvature 2.2. The invalid linear
narrow mesh is labelled diagnostic-only and has no printable export. C2 shows a
softer central transition while retaining the surrounding form. This observation
does not approve its silhouette or formula.

The valid C2 narrow fixture passes STEP through Replicad and a second CAD reader,
including volume and millimeter placement. The independent mesher emits collapsed
polar-edge triangles: only exactly repeated-vertex zero-area triangles are removed
before unchanged manifold/volume checks. No proximity welding or hole repair.
STL passes its independent reader. Both narrow and broad curved 3MF fixtures pass
Three's reader for closed meshes, volume, bounds and `[137, -46, 9]` translation.

OrcaSlicer imports the narrow 3MF and produces an actual 45,110-triangle STL with
matching dimensions and volume (relative error 0.000944315). It preserves XY but
moves the floating input down 9 mm onto the bed; `slicer-evidence.json` records this.
Original 3MF placement was verified separately. The initial `--info` call failed
without diagnostics; `--arrange 0 --export-stl` succeeded and its file was checked.
No physical print was performed.

The explicit `--comparison-artifacts` C2 run, including exports, repeats 11/12 at
20.9 s / 616,534,016 sampled RSS bytes and exits 1. This is not latency qualification.
Native exports are written only after mesh checks pass. All artifacts remain local.

#### Public-behavior observations

A public trial was inspected through ordinary controls in disposable contexts.
No source, implementation formulas or assets were copied. With movement reset and
continuous Spiral selected, square panels rendered visibly faceted geometry: the
100-piece view reported 2,190/7,536 total triangles for narrow/broad tops; an 81-piece
odd-grid view reported 2,028/5,988. These are UI-reported counts, not verified files.
Downloads were unavailable. A spiral-looking preset combined Dome with separate
movement, so its appearance cannot establish standalone Spiral field behavior.
These observations establish neither native STEP capability nor an algorithm
that can replace the independently developed CAD route.

#### Decision and verification

Recommendation: review C2 as the provisional direction for further construction,
then resolve the broad/straight budget case under the same limits before P2. C2
is not selected automatically; comparison approval does not approve a replacement
formula. C1 is not a qualified fallback. Full starter, means/planes, general
clipping, identification, retained editing and whole-assembly exports remain pending.

The user answered “yes” to this direction on 2026-11-03. Continue C2 construction
and resolve the broad-top/straight-side case under the existing limits. This is
provisional direction approval, not final P2 acceptance or production integration.
The original linear comparison remains reproducible.

Three pure comparison tests pass. The targeted C2 native regression passes after
exact collapsed-triangle normalization in the independent reader. Full
`npm run check` passed: scaffold validation, both typechecks, production build,
**111 Node tests** and **70 browser tests** (2.0 minutes for the browser suite).
Output: `artifacts/phase03-center-comparison-check.log`. These regressions do not
override the remaining native qualification failure. `git diff --check` passed.

### C2 construction checkpoint — triangle blocker resolved

Following the approved provisional C2 direction, narrower angular charts reduce
the mesher's refinement cost without changing the field. C2 now uses angular
degree 10 with sector count `ceil(angleSpan*arms/4)`; linear/C1 retain degree 12
and the previous divisor 6. Every chart still carries the same whole-domain error
check. Radial construction, tolerances, native validation and production budgets
are unchanged. Degree-8 boundary reduction and whole-cycle angular charts did not
qualify and were reverted; their diagnostic logs remain in artifacts.

The supervised twelve-case C2 matrix now **passes 12/12**, exits 0, and still
reports `checkpointComplete: false`. It took 26.0 s with sampled whole-process
RSS of 703,201,280 bytes. Evidence: `artifacts/shape-surface-c2-narrower-charts.log`.
This is a small diagnostic matrix, not repeated latency or browser qualification.

| Centered case | Canonical triangles | Control poles |
| --- | ---: | ---: |
| Narrow top, straight sides | 73,868 | 1,264 |
| Narrow top, curvature 2.2 | 79,126 | 2,408 |
| Narrow top, curvature 4 | 66,836 | 1,576 |
| Broad top, straight sides — former failure | 98,886 | 2,024 |
| Broad top, curvature 2.2 | 92,086 | 3,960 |
| Broad top, curvature 4 | 93,008 | 2,552 |

All canonical meshes pass closed/manifold/winding and 0.1% native-volume checks
below 100,000 triangles. All native constructions stay below 4,096 poles and the
existing error allocations. The worst broad cases have little headroom; these
results do not guarantee other parameters or assembly sizes.

The narrow curved and formerly failing broad straight fixtures each pass two
STEP readers and independent STL checks. The independent STEP reader creates its
own tessellation: 60,178 and 108,632 triangles respectively, versus canonical
79,126 and 98,886. That diagnostic uses an explicit 500,000-triangle test ceiling;
it does not replace the 100,000-triangle canonical part assertion or alter runtime
budgets. Topology, volume and placement checks remain unchanged.

The explicit artifact run also passes 12/12 (`shape-surface-c2-chart-exports.log`).
`artifacts/shape-surface-comparison/native-c2-chart-comparison.png` adds matched
straight-sided views. Four C2 3MF files (both ratios, straight/curvature 2.2) pass
the independent browser reader. OrcaSlicer imports and re-exports the formerly
failing broad/straight file as a valid 98,886-triangle STL, with relative native
volume error 0.0000092108, preserved dimensions/XY and the documented -9 mm bed
shift. Evidence: `smooth-c2-0.8-c1-slicer-evidence.json` beside the comparison.

Targeted C2 reader regressions pass. Final `npm run check` passed scaffold validation,
both typechecks, production build, **112 Node tests** and **70 browser tests**
(2.3 minutes for the browser suite). Log: `artifacts/phase03-c2-chart-final-check.log`.
The original linear rejection regression remains.

The first full run passed all Node tests but failed four development-browser
checks while loading or generating models. Targeted runs reproduced delays even
after stopping the owned review servers and rebuilding Vite's cache. Failure
traces and logs remain under `artifacts/phase03-c2-chart-*`. Vite debug output
showed multi-second source resolution. An isolated watcher-exclusion experiment
loaded promptly; a later control also recovered, so no single cause is proven.
The final configuration excludes generated `artifacts/` and `playwright-report/`
trees from development watching. Source/test-fixture hot reload remains enabled;
artifact pages require manual refresh. No test timeout or assertion was relaxed.
All checks then passed. The local review servers were stopped during diagnosis;
the retained native screenshots remain available.

R3 still owns means, planar fitting, general clipped/nonconvex parts, plinth and
identification, complete starter/family views, assembly exports and retained-design
budgets. This resolves the specific R2 triangle blocker, not the complete P2 gate.
