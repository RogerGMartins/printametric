# Surface and assembly probes

Historical checkpoint only. Use [current contracts](../README.md) for implementation.

### R3 area, footprint and starter probes

The rectangular moment routines cover all seven fields with explicit error/work
bounds. `surface-moments.ts` owns dispatch and constrained planar fitting;
family-specific modules own boundary integrals. Linear Spiral center cases can
still exhaust their bounded work. The selected C2 investigation is explicit and
does not change the saved design format. Nonrectangular area integration remains
pending. Native capability helpers remain under `tests/support/`.

```sh
node --test tests/wall-art-surface-moments.test.mjs tests/wall-art-planar-native.test.mjs tests/wall-art-footprint-native.test.mjs tests/wall-art-surface-modes.test.mjs
node scripts/qualify-shape-surface-starter.mjs 2.2
node scripts/qualify-shape-surface-starter.mjs 1
node scripts/qualify-shape-surface-starter.mjs 4
node scripts/check-shape-surface-starter.mjs <generated-starter-directory>
```

The starter command creates timestamped directories under ignored
`artifacts/wall-art-shape-surface/`. It uses five isolated 20-part workers for the
100-piece Wave fixture, then writes `starter.step`, `starter.stl`, `starter.3mf`,
the preview manifest and a report. Each full generation/export run has a 120-second
watchdog, a sampled 2 GB process cap and aggregate mesh/output limits. The reader
command separately checks 100 native STEP solids, 100 independent STEP meshes and
100 STL placements. Its input files are capped at 256 MiB. A passing fixture is
not a general capacity tier; every report retains `checkpointComplete: false`.

The footprint test uses real clipped phase-02 bases. It proves radial containment
before constructing a flat top; an invalid intermediate taper is rejected even
when its final top fits. CAD vertex endpoint mapping is bounded and topology-based,
not a proximity weld. Diagnose those paths in `shape-surface-footprint-native.mjs`
and `shape-surface-vertex-mesh.mjs`. The tests do not certify general curved tops
or the local engraving floor without a plinth.

Retained starter views and independent 3MF/slicer evidence are linked in the
[R3 progress checkpoint](surface-moments.md#r3-progress--area-native-footprints-and-assembled-starter).
These local HTML/scripts are evidence, not application routes or CI dependencies.
The full P2 visual/export review and production integration remain pending.

### R3 contour, anchor and bare-identification probes

```sh
node --test tests/wall-art-contour-moments.test.mjs tests/wall-art-spiral-contour.test.mjs tests/wall-art-footprint-native.test.mjs tests/wall-art-bare-identification.test.mjs tests/wall-art-native-anchor.test.mjs
```

`surface-contour-moments.ts` integrates all seven surface families on native
rational contours, including concave footprints. Harmonic fields use signed fans;
Ridges and Dome use Green boundary integrals with bounded weak second derivatives
across creases and the disk edge. Their family-specific contour modules share
real rational-curve derivative helpers. Whole-chart bounds and 65,536 combined
geometry/field evaluations limit work. Spiral uses analytic radial primitives,
whole-chart Gauss bounds and explicit origin/envelope-join remainders. Its center
mode remains an argument: `linear` by default, or explicit `smooth-c1`/`smooth-c2`
for the investigation. Tight native plane fixtures select provisional C2.
`surface-contour-plane.ts` fits area-weighted planes and certifies their complete
boundary constraints. Native footprint probes use four outline families and five
layouts, with Wave/Ridges/Dome/Spiral planes; curved sloping caps also pass native STEP
and independent STL readers. The Ridges periodic primitive removes cancellation
without changing the field. Dome uses control-hull bounds to distinguish interior,
exterior and disk-crossing curves. Work exhaustion remains a visible rejection.

`nativeFootprintMoments` accepts an explicit anchor and top-domain ratio. Its fitted
coefficients use that anchor. `buildAnchoredPlanarFootprint` instead accepts physical
slopes relative to the source centroid and returns the local solid with its required
world translation. Do not substitute the original centroid for that translation.
`shape-surface-anchor.mjs` bounds native-distance search at 4,096 samples; exhaustion
rejects. These numerical constants remain checkpoint proposals for P2 review.

`shape-surface-bare-identification.mjs` checks cutter prisms against actual material.
A proven missing floor omits both marks. If no prism proves failure but a residue
is ambiguous, generation rejects; native-operation failures also propagate. The
tests cover below/at/above-floor slabs, sloping material and retained source solids.
Callers must separately establish bare-material validity before identification.
These helpers remain isolated tests, not production generator-3 dispatch. Current
evidence and remaining scope are in the [contour checkpoint](surface-moments.md#r3-progress--contours-planes-anchors-and-bare-identification).
The [Ridges/Dome extension](surface-moments.md#r3-progress--ridges-and-dome-contour-moments)
records independent area oracles, native matrices and export evidence.
The [Spiral extension](surface-moments.md#r3-progress--spiral-contour-moments)
adds curved center/join and high-arm checks. Break in
`surface-spiral-contour-moments.ts` at radius bounds, radial primitive evaluation
and chart rejection to distinguish arithmetic, depth and work exhaustion. The
radius-ratio certificate handles a contour exactly on the center-envelope join;
the tighter radial-decay bound supports plane fitting without changing tolerances.

### R3 continuous native footprints

```sh
node --test --test-concurrency=1 tests/wall-art-curved-boundary.test.mjs tests/wall-art-continuous-footprint.test.mjs
npm run check:awake
```

`buildBoundarySurface` in `tests/support/shape-surface-boundary-native.mjs` accepts
an optional native `footprint`. That route selects the bounded anchor, checks
homothetic containment and top span, trims native spline caps to the scaled native
face, and builds flanks from their shared boundaries. Its result is local to the
selected anchor; use the returned `translation` for preview/export placement.
The existing rectangular comparison keeps its world-coordinate contract.

Wave, Dunes, Ring, Dome, Ridges and Random each cover twenty selected outline/layout
cases. These select the largest eligible part, not every clipped fragment. A mixed stepped/
continuous fixture uses the actual area mean. An independent volume oracle combines
area moments, native boundary integration and the analytic side profile. It uses
adaptive native volume integration; the default native volume estimate was not
accurate enough for the oracle's tighter comparison. The curved Wave fixture also
passes native STEP and independent STL readers in the portable suite.

The two retained Spiral fixtures now fit the unchanged 4,096-pole limit. Compact
boundary candidates use a monotone XY coordinate and certify both remaining
coordinates over every native Bézier span. The allowed boundary error includes
amplification at the wider flank base. Rational or uncertified candidates retain
the original curve; an excessive final control net still rejects before export.
The unreduced Spiral fixture exercises that rejection. Diagnose top trimming,
free-edge reduction and flank pole accounting through the builder's stage callback.
`shape-surface-boundary-reparameterize.mjs` owns candidate selection and complete-
curve residual checks; `shape-surface-curve-residual.mjs` bounds the polynomial
composition, rather than accepting a sampled match. General family qualification
remains incomplete. The optional compact chart/profile strategies keep complete-
domain error certificates while reducing repeated control points. The footprint
builder can also prove vertical bounds from the analytic field range plus its
certified approximation error; high-degree control hulls alone can be too broad.
The rectangular comparison retains its original strategies. Center-covering compact
C2 Spiral charts now follow constant phase: `theta = u + angularTwist * v`, where
`v` is normalized radius. `BoundaryPatch.angularTwist` documents that coordinate
mapping. The physical field, meshing tolerances and triangle/node limits are unchanged.
The retained hexagonal center now passes at 86,672 canonical triangles. Diagnose
chart coordinates and their full-domain XY/height bounds in `surface-sampling.ts`.
See the [phase-aligned center checkpoint](surface-footprints.md#spiral-center-tessellation--phase-aligned-charts) and the
[expanded family checkpoint](surface-footprints.md#r3-progress--expanded-continuous-families).
See the [Spiral resolution](surface-footprints.md#spiral-control-net-blocker--resolved-for-the-retained-fixtures)
for the measured control nets and exports.
See the [continuous checkpoint](surface-footprints.md#r3-progress--continuous-native-footprints)
for measured export evidence, the Node file-concurrency investigation and remaining
material/error/retention qualification. These helpers are isolated capability code.

### R3 continuous identification

```sh
node --test --test-concurrency=1 tests/wall-art-identified-footprint.test.mjs
```

`shape-surface-identified-footprint.mjs` accepts an already material-checked native
candidate. It preserves the existing area-centroid-first identification search,
then returns cuts and identification coordinates in the selected shape-anchor
frame. Its mesh callback reads the **identified** solid; reusing the source callback
would export the uncut part. Retain the returned translation for all formats.

Seven continuous-family fixtures check successful no-plinth engraving and valid
Map-only retention after a proven floor failure. Too-thin fixtures reject before
identification. The fallback-anchor fixture checks four-digit glyph/arrow placement
with and without a plinth, source retention and propagated native failures.
These are bounded fixtures, not general material qualification. See the
[identification handoff checkpoint](surface-assembly.md#r3-progress--continuous-identification-and-final-solid-handoff)
for reader/slicer evidence and remaining P2 work.

### R3 native assembly checks

```sh
node --test --test-concurrency=1 tests/wall-art-surface-assembly.test.mjs tests/wall-art-boundary-native.test.mjs
```

`shape-surface-assembly.mjs` qualifies at most 32 already material-checked final
parts in one diagnostic heap. It validates identity/placement before native work,
uses native world bounds and full-solid distances, then checks shared aggregate
canonical budgets. It does not reuse the v2 taper hull. Seven-part engraved and
Map-only assemblies retain the previous sources while checking STEP and streamed
STL/3MF. Overlap, insufficient clearance and invalid input reject before return.

`measureBoundaryVolume` uses adaptive native integration before mesh comparison.
The non-adaptive convenience API can exceed the 0.1% mesh-volume allowance on thin
curved solids. Numerical integration uncertainty contributes to the comparison;
the existing mesh tolerances and triangle limits remain unchanged. Diagnose the
reference value before assuming that more mesh triangles will resolve a mismatch.
See the [assembly checkpoint](surface-assembly.md#r3-progress--native-assemblies-and-volume-reference)
for independent field-volume evidence and remaining full-tier memory qualification.

### R3 fractional side profiles

Fractional side-profile diagnosis: run
`node --test --test-concurrency=1 tests/wall-art-surface-domains.test.mjs tests/wall-art-planar-native.test.mjs`.
For curvature between 1 and 2, `surface-fit.ts` uses a finite convex-tangent remainder
on the interval touching zero. Other intervals retain their second-derivative bound.
The tests exercise both profile strategies and all three native builders, including
untapered parts and STEP round trips. Tight fits can still exhaust the existing
degree/refinement budget; a finite endpoint bound is not a blanket range guarantee.
