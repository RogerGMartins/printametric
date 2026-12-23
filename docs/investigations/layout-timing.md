# layout-timing

Historical checkpoint only. Use [current contracts](../README.md) for implementation.

### Memory revision — 2 GB approved

The user requested: “it should be ok, lets do the memory limit as 2gb for now and
continue. then do the pr”. This approves continued implementation with a literal
**2,000,000,000-byte** v2 memory limit. It replaces the earlier v2 estimated and
measured memory limits for current qualification; historical failed reports retain
their original limits. The browser sampler includes the dedicated browser process
group and controller RSS. Estimated accounting includes accepted/candidate buffers
and active native-batch reservations. Native batches reserve one sixth of the total
each (333,333,333 bytes), so three active heaps reserve half the total and leave
room for retained data and browser overhead. This replaces the old 192 MiB internal
reservation within the approved aggregate cap. The three-worker initial/two-worker
replacement candidate, 120-second watchdog, geometry tolerances,
4000-part target and temporary disk reservation remain the current contracts.

Resume the real 512-part checkpoint, then the larger real geometry, replacement,
rendering and export gates. The larger cap is permission to qualify, not evidence
that those gates pass. Finish the feature and checks before creating the requested PR.

Results under the approved cap:

| Fixture | Result | Elapsed | Sampled peak |
| --- | --- | ---: | ---: |
| 1600×800 rectangle/square, 512 numbered parts | Completed once | 19.4365 s | 1,201,004,544 bytes |
| 2000×2000 rectangle/triangular, top ratio 0.99 | Watchdog; 2816 parts last reported | 120.0186 s | 1,262,333,952 bytes |

The triangular probe first exposed coarse-mesh volume error on a clipped edge
part. Bounded refinement at 0.05, 0.01, 0.002 and 0.0004 mm resolves that case
without weakening C2 volume agreement or the triangle ceiling. A regression checks
the canonical numbered part and rejects invalid input before CAD. A subsequent
attempt hit the old 192 MiB per-batch reservation, which is superseded by the
approved aggregate allocation above. Convex native polygon half-planes now reject
impossible glyph placements before constructing cutters; accepted placements still
pass native containment and distance checks. These are geometry-preserving changes.

Evidence in `artifacts/wall-art-layouts/`:

- `real-512-2026-11-02T22-13-17-018Z.json`: completed 512 parts, 512 engraved,
  80,912 triangles, 22,292 counted operations, 5,422,547 retained bytes.
- `real-rectangle-triangular-2000x2000-2026-11-02T22-21-02-620Z.json`: timed out
  with 504,556 candidate triangles, 147,461 counted operations and 39,347,640
  retained bytes last reported. Earlier geometry/reservation failures remain saved.

Both runs are initial generation only. The large run did not complete generation
or reach final clearance. Replacement, renderer and export allocations, all-family
maximum cases and cold/warm p95 qualification remain open. The 2 GB memory revision
does not authorize a longer watchdog; the existing failed-tier review stop applies
to the timing failure.

Verification after the memory revision and mesh/fitting changes: `npm run check`
under Node 24.15.0 passed scaffold validation, both typechecks, the production build,
**55 Node tests and all 58 Chromium production/development tests**. Node tests took
40.2 seconds; browser tests took 1.1 minutes. The regression gate passes, but the
separate large-layout timing qualification still fails.

The user selected **“Keep 120 s (Recommended)”** at the timing review. Continue
profiling and geometry-preserving optimization within the approved literal 2 GB
cap, the 120-second watchdog and the existing part/geometry limits. The three-worker
initial / two-worker replacement candidate remains fixed. This authorizes the next
optimization pass, not a longer timeout or a worker-count comparison.

### Native timing optimization — initial large job passes

The stage profiler (`scripts/profile-native-layout.mjs`) measured 32 numbered
interior triangles: relief construction took 961 ms and engraving 1251 ms, versus
280 ms for mesh generation and 129 ms for archival. A polygon-only optimization
constructs the vertical base and ruled relief with one three-section native loft,
removing the base/relief Boolean union. The same relief stage then took 188 ms.
Curved bases retain the analytic extrusion and separate relief union.

The next large run built all 3808 parts but timed out during clearance. Native
straight-edge contours now supply a conservative convex envelope containing both
base and X-transformed top vertices. Bilinear ruled sides stay inside that envelope.
Separated support intervals, with the CAD tolerance allowance, prove separation
without restoring both native snapshots. Curved contours and unproven pairs retain
the full-solid native distance check. No display-mesh approximation proves clearance.
The all-family regression also checks every original AABB pair natively, including
pairs eliminated by the new envelope. An independent diagonal-triangle fixture
retains a sub-minimum gap and eliminates only sufficient gaps.

The unchanged large fixture then completed once:

| Result | Measurement |
| --- | ---: |
| Retained / excluded parts | 3808 / 80 |
| Engraved / map-only IDs | 3646 / 162 |
| Generation including clearance | 92.2022 s |
| Sampled browser/controller peak | 1,129,480,192 bytes |
| Canonical triangles | 705,608 |
| Counted operations | 171,380 |
| Retained data estimate, including metadata | 53,052,350 bytes |

Evidence: `artifacts/wall-art-layouts/real-rectangle-triangular-2000x2000-2026-11-03T06-58-00-279Z.json`.
The earlier clearance timeout remains in the same directory with timestamp
`2026-11-03T06-52-54-894Z`. All 14 focused partition/identification regressions
passed after these changes. This is one initial job, not p95 or editing capacity.

The next fixture retains actual accepted native snapshots and canonical meshes
while a two-worker replacement runs. Height-only edits may reuse immutable base
contours when every footprint input matches; changed footprint inputs repartition.
Shared contour data is not mutated, and replacement failures preserve the accepted
snapshot. This fixture still precedes renderer and export qualification.

The first retained height-edit probe completed initial generation in **89.3635 s**
and replacement in **119.4954 s**, with a combined sampled peak of
**1,138,114,560 bytes**. It retained the previous 53,052,350 bytes while changing
relief height from 20 to 21 mm. Both jobs produced 3808 parts. The replacement
reused immutable bases, used two workers, and retained 53,054,064 bytes. Evidence:
`artifacts/wall-art-layouts/real-rectangle-triangular-2000x2000-replacement-2026-11-03T07-05-15-473Z.json`.
Its half-second margin does not qualify repeatable editing or renderer overlap.

A subsequent convex-base engraving certificate proves containment and edge
clearance from native straight-edge half-planes and every glyph/arrow vertex.
It requires a 1.2 mm clearance plus twice the CAD tolerance. Curved, concave or
uncertain placements retain native containment and distance checks. Independent
tests reconstruct each glyph bar and verify native outside area and boundary
distance for all 18 numeral/mark cases and the clipped triangular regression.
All 14 partition/identification tests and the app typecheck passed. Removing Boolean
simplification and enabling partial-coincidence gluing did not improve timing;
both experiments were reverted. The profiler still attributes most engraving time
to the final pocket Boolean and validation (954 ms per 32 interior triangles).

### Actual renderer qualification

`LAYOUT_RENDER=1` mounts the production `WallArtPreview` in the isolated fixture.
The accepted renderer stays mounted during replacement. Its normal arrays,
materials and GPU allocations coexist with accepted native snapshots and candidate
batches. The fixture checks actual canvas pixels before accepting the rendered
candidate; generation plus rendering stays inside the same 120-second watchdog.
This includes the renderer, not the application shell or exports.

The 512-part rendered height-edit probe passed once: **15.2072 s** initial,
**16.5491 s** replacement, and **1,109,745,664 bytes** sampled peak. Actual rendering
took 353/115 ms and produced nonblank 1265×640 frames. Evidence:
`artifacts/wall-art-layouts/real-rectangle-square-1600x800-replacement-render-2026-11-03T07-23-48-339Z.json`.
Earlier renderer-fixture failures remain recorded: the probe initially mistook
canvas fallback HTML for a failure and created the WebGL context before Three,
which changed its framebuffer options. Both fixture errors were corrected without
changing the production renderer. These earlier results are not capacity evidence.

The subsequent large rendered-fixture request failed **before rendering**:
`real-rectangle-triangular-2000x2000-replacement-render-2026-11-03T07-26-01-398Z.json`.
Initial generation reached 1920 completed parts at 120.0117 s, with 121,787 counted
operations, 320,342 triangles and 32,904,592 retained candidate bytes last reported.
Sampled peak was 1,089,531,904 bytes. No accepted design or canvas existed yet, and
the replacement did not run. This is a timing failure, not evidence that renderer
allocation caused it. No other test or benchmark command ran concurrently.

The earlier successful 3808-part generation and near-timeout replacement remain
valid single-run observations, but this failure demonstrates unqualified timing
repeatability. The source of the variation is not established. R4's failed-tier
review stop applies before editor integration or the requested completion PR.
The 2 GB cap, 120-second watchdog, geometry tolerances and fixed worker policy
remain unchanged. No production v2 dispatch or exports have been enabled.

Regression verification after this checkpoint: `npm run check` under Node 24.15.0
passed scaffold validation, both typechecks, the production build, **56 Node tests
and all 58 Chromium production/development tests**. Node tests took 42.7 seconds;
browser tests took 1.1 minutes. This passing regression gate does not override the
separate failed large-layout timing qualification.

### Measured-capacity continuation — approved

The user requested: “its fine for now. just record the limit. how many parts can
be done within that time. lets continue further”. This approves continuing the
remaining geometry, export and editor work without making repeatable 4000-part
throughput a prerequisite. It does not raise the timeout or memory cap, approve
invalid geometry, or establish a smaller guaranteed capacity from partial progress.

| Evidence at the current 120-second limit | Interpretation |
| --- | --- |
| 512 parts: 15.2 s initial / 16.5 s replacement, actual renderer retained | Completed measured editing case; one run, not a universal guarantee |
| 3808 parts: 89.4 s initial / 119.5 s replacement, no renderer | Completed once; timing was not repeatable |
| Latest large request: 1920 completed parts at timeout, before rendering | Partial progress only; not an accepted design or a 1920-part supported limit |

Keep 4000 as the hard retained-part ceiling, 120 seconds per generation/selected
export and literal 2 GB aggregate memory. Actual capacity depends on geometry and
the machine. No automatic truncation, dropped pieces or smaller substitute design.
Expose timeout/budget failures and retain the previous model and its export source.
The UI/docs may report completed measurements but must not advertise a guaranteed
part count or the failed full-tier p95 target. Preserve historical failed evidence.

Continue T2/T3 correctness and all-family exports, then T4/T5 bounded v2 integration
with cancellation, atomic acceptance and exclusion consent. Verify integrated
representative cases and failure recovery in T6. Large-tier repeatability remains
recorded as an unqualified performance limitation rather than a stop on further
implementation. The requested completion PR still follows the remaining acceptance
checks and the shared regression gate; this decision does not mark the feature done.

### Continued geometry and export checks

The all-family export regression now builds the actual clipped, tapered and
engraved geometry for all **20 outline/layout combinations**. Each family uses
a fresh native heap. It archives and restores each part, assembles bounded native
STEP fragments, reimports through Replicad and independent occt-import-js, and
checks native validity, volume, curved surfaces, names, units and placement.
STL is checked by Three's reader; streamed 3MF is checked for exact canonical
vertex/index data and assembly transforms. These are small correctness fixtures,
not capacity measurements. Sources: `tests/wall-art-layout-exports.test.mjs` and
`tests/support/layout-export-worker.mjs`.

The browser probe now accepts `LAYOUT_EXPORTS=step,stl,3mf`. It uses a disposable
persistent profile to qualify disk-backed output while retaining the accepted
native snapshots and actual renderer. STEP restores at most 32 parts in a fresh
native heap and supplies one fragment at a time to the streaming assembler.
STL and 3MF use the same accepted canonical meshes. Each selected export has its
own 120-second watchdog. Download leases are released after actual download.
Independent mesh-reader inspection is additional test allocation included in
the sampled process peak, not part of export timing.

The real 512-part square probe completed generation, height replacement and all
three downloads within their separate 120-second limits:

| Stage | Measured time | Download size |
| --- | ---: | ---: |
| Initial generation + preview | 16.9099 s | — |
| Replacement + preview, accepted design retained | 41.9640 s | — |
| Native STEP, 16 streamed fragments | 76.3898 s | 87,848,849 bytes |
| Binary STL | 0.7037 s | 4,045,684 bytes |
| Standard 3MF | 1.1007 s | 309,437 bytes |

Combined sampled peak: **1,157,406,720 bytes**. Three's independent readers confirmed
80,912 STL triangles and 512 3MF objects with bounds `[-798.75,-398.75,0]` to
`[798.75,398.75,31]` mm. The full 87.8 MB STEP download has not been independently
reimported; small all-family STEP outputs have. Evidence:
`artifacts/wall-art-layouts/real-rectangle-square-1600x800-replacement-render-2026-11-03T08-09-41-054Z.json`.
The 42-second replacement is another reason not to claim the original 30-second
512-part p95 target. It stays within the accepted 120-second limit.

OrcaSlicer imported the real 512-part 3MF with `--arrange 0`; its reported objects
were manifold and had the expected 47.5×47.5×31 mm dimensions. An attempted STL
re-export exposed a Windows filename problem: Orca used colon-containing stable
IDs as filenames. Despite exit code 0, it produced no files. The v2 streamed 3MF
writer now uses portable `Part-N` display names and retains full stable identity
in the standard `partnumber` attribute. The regression checks both. A new four-part
3MF passed Three's reader and Orca then produced all four expected nonempty STL
files in `artifacts/wall-art-layouts/orca-portable-names/stl/`. The original failed
512 export remains evidence; it is not reported as a successful re-export.

Curved numeral sizing no longer uses a coarse inscribed-polygon span as the
requested size. Span bounds refine until they select the same 0.05 mm glyph step;
an unresolved boundary fails explicitly. Complete native circles, including two
semicircle edges, use their exact diameter. Tests cover rotated ellipse bounds,
1.19/1.2/1.21 mm circular span thresholds, and the full 16.15 mm requested number on
a 47.5 mm radial center disk. Native glyph containment remains independently checked.

`scripts/render-layout-fixtures.mjs` produces the contour/glyph review sheet in
`artifacts/wall-art-layouts/fixture-review.html` and `.png`. It shows all twenty
native post-gap contour families, original digits, and minimum-size number/arrow
combinations. The agent inspected the sheet; user fixture approval remains open
under the original T2/T3 review gate. Physical print readability remains unverified.

Full verification after these changes: `npm run check` under Node 24.15.0 passed
scaffold validation, both typechecks, production build, **59 Node tests and all
58 production/development browser tests**. Node tests took 160.8 seconds, including
the new twenty-family native export matrix; browser tests took 1.8 minutes.
The application still dispatches generator 1. V2 coordinator/editor integration,
production disk-export lifetime and remaining acceptance checks precede the PR.
