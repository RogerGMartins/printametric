# Surface construction

Historical checkpoint only. Use [current contracts](../README.md) for implementation.

P0 provides checkpoint-only v3 parameter validation and seven pure surface fields.
The application still uses the supported v1/v2 paths. The current P1 native route
is an isolated rectangular capability experiment, not the phase-03 generator.
Its failed gate and proposed construction revision are recorded in the
[phase-03 plan](surface-trials.md#implementation-checkpoint--native-construction-blocker).

```sh
node --test tests/wall-art-shape-surface.test.mjs tests/wall-art-shape-native.test.mjs
node scripts/qualify-wall-art-shape-surface.mjs
node scripts/qualify-wall-art-shape-surface.mjs --boundaries --family=spiral
npm run check
```

The qualification command defaults to 126 fixed fixtures, including nonsmooth
boundary regions. It currently exits **1** with 18 deviation rejections; this is
the recorded construction failure, not an installation error. `--boundaries`
restricts the matrix to the center and Dome-edge locations; `--family` selects one
of the seven family names. A passing subset is not full qualification. Every
report sets `checkpointComplete: false` until a separate complete P2 exists.

Reports use timestamped names under ignored
`artifacts/wall-art-shape-surface/checkpoint/`. They include fixed diagnostic
parameters, stable fixture IDs, native stage, sampled residuals, triangle counts,
volume agreement and elapsed time. The supervisor terminates the worker after
120 seconds or a sampled whole-process RSS above 2,000,000,000 bytes. Node RSS
includes controller and worker; it is not exact peak or browser memory. Keep
failed reports when changing the construction; do not average failures away.

For diagnosis, break in `tests/support/shape-surface-native.mjs` at top interpolation,
shared flank control-net construction, sewing, solid validation and
`meshRectangleSurface`. The last function rejects bad sampled fits **before**
meshing. An earlier bad Spiral interpolant exhausted memory in the mesher; its
stage trace is retained in the plan evidence. Off-grid sampled residuals can reject
a fit but cannot prove a global error bound. Kernel validity is a separate check.

The numeric tests pin provisional random words for surface seeds 1/5000/9999,
physical-scale and rotation examples, inactive validation and old-version dispatch.
Native regressions compare profile volume with an independent integral, reimport
a curved Wave STEP through two CAD readers, check STL placement, and reproduce
all three failed regions without entering the mesher. These regressions run in
the ordinary gate. No production debug controls, user-design logging or external
service is needed. Full starter visuals, 3MF/slicer evidence and general clipped
part construction remain pending; the capability tests do not replace them.

The approved piecewise revision has a separate diagnostic matrix:

```sh
node --test tests/wall-art-surface-domains.test.mjs tests/wall-art-surface-certificates.test.mjs tests/wall-art-boundary-native.test.mjs
node scripts/qualify-wall-art-shape-surface.mjs --piecewise
node scripts/qualify-wall-art-shape-surface.mjs --piecewise --family=spiral
```

`--piecewise` selects 36 Spiral/Ridges/Dome cases across two locations, two top
ratios and three side profiles. It currently exits 1: 33 meshes pass and three
narrow Spiral-center meshes fail, despite valid native solids. Refinement remains
bounded by 100,000 triangles per part. Reports use `native-piecewise-*.json` names;
the original 126-case route remains available without this flag. Neither matrix
constitutes the full starter/assembly/export visual checkpoint.

Break in `surface-sampling.ts` for domain/error/work bounds, and in the isolated
`shape-surface-boundary-native.mjs` and `shape-surface-boundary-mesh.mjs` helpers
for native trimming, boundary reduction and mesh rejection. The residual helper
bounds entire polynomial intervals; point sampling is supplementary evidence.
The native regression retains a real CAD-valid/mesh-invalid Spiral case so that
future changes cannot bypass mesh validation. Failed seam experiments are kept in
ignored artifacts, not imported by tests or the app. See the
[revised checkpoint](surface-trials.md#revised-construction-checkpoint--spiral-tessellation-blocker)
for measured results, limitations and the next review decision.

The approved Spiral-center comparison is also isolated:

```sh
node --test tests/wall-art-spiral-center.test.mjs tests/wall-art-boundary-native.test.mjs
node scripts/qualify-wall-art-shape-surface.mjs --piecewise --family=spiral --spiral-center=smooth-c2
node scripts/qualify-wall-art-shape-surface.mjs --piecewise --family=spiral --spiral-center=smooth-c1
```

The default remains `linear`. C2 now passes all 12 cases after bounded angular-chart
changes and exits 0; the formerly failing broad/straight canonical mesh has 98,886
triangles. C1 still passes 9 of 12, with native validity failures at narrow centers,
and correctly exits 1. The modes are not
saved parameters or production UI options. Tests preserve the linear baseline,
exterior field, whole-domain bounds and exact input values.

Add `--comparison-artifacts` to a Spiral piecewise run to write matched native
tessellations and selected STEP/STL/3MF files under ignored
`artifacts/shape-surface-comparison/`. Invalid tessellations may be labelled for
diagnostic viewing, but printable exports require the normal mesh checks first.
The local `viewer.html` and screenshot are review evidence, not CI prerequisites.
Narrow curved and broad straight C2 regressions check two STEP readers and STL;
local browser evidence checks four 3MF files and a broad straight slicer import.
The independent STEP reader retessellates CAD and uses a separate 500,000-triangle
diagnostic ceiling; canonical generation remains capped at 100,000 per part.
See the
[current construction checkpoint](surface-trials.md#c2-construction-checkpoint--triangle-blocker-resolved)
for actual measurements, exact collapsed-triangle normalization and the slicer's
bed-placement behavior. These individual files do not qualify whole assemblies.
