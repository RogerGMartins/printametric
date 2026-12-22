# layout-trials

Historical checkpoint only. Use [current contracts](../README.md) for implementation.

### Feasibility implementation evidence

The approved revision now has experimental helpers in `tests/support/` and
`scripts/qualify-layout-batches.mjs`. The application still uses generator 1.

- Batches retain compressed native snapshots and independent mesh arrays in the
  controller. Each native worker transfers its outputs and terminates before the
  next starts. Compiled WASM code and small immutable native glyph templates can
  be reused across fresh heaps. This does not share native handles or WASM memory.
- A first 512-part run completed with 4,118,225 retained bytes and 362,303,488 bytes
  peak controller-plus-worker RSS. Its **115.13-second** runtime failed the
  30-second checkpoint. A later compiled-code/template-reuse run stopped at the
  120-second watchdog after 256 parts, at 289,447,936 bytes peak RSS. These runs
  bound the experimental memory path; neither qualifies throughput or measured
  accepted/candidate/UI overlap. Timing varies greatly between batches.
- The perforated-profile alternative also stopped at 120 seconds after 256 parts,
  at 297,164,800 bytes peak RSS. Its small 32-part run passed at 2.41 seconds, which
  did not predict the longer run. Neither path meets the original timing gate.
- Fresh-worker binary snapshots preserve cylinder, trimmed ellipse, arch,
  nonconvex annular-sector and engraved-part surface types, volume and mesh bounds.
  Wrong identity/kernel/version, corrupt bytes and size violations reject before
  native access. The experimental helper has an 8 MiB per-snapshot guard; this is
  not a new supported-design limit.
- An alternative native construction extrudes a perforated bottom layer and joins
  it to the upper blade. Native intersection-volume comparisons and closed-mesh
  checks match Boolean pockets for 1, 6, 9, 10, 99, 100, 999, 1000 and 4000. This is
  a fixture optimization experiment, not a replacement v2 generator.
- A bounded STEP fragment assembler preserves strings/comments while remapping
  entity IDs, checks the pinned AP214 schema, millimeter units and reference
  closure, and rejects unsupported syntax. Two restored native fragments with
  unequal nonzero placements pass Replicad and independent occt-import-js import,
  including analytic cylinder surfaces and engraved geometry. This small test
  does not qualify a full-size export or browser temporary storage.

R2 still needs measured snapshot overlap and cross-batch clearance. R3 still needs
large-file throughput/memory, streaming 3MF, actual OPFS download/lifetime tests and
slicer verification. The 4000-part tier and editor integration remain unqualified.

Per the approved stop condition, pause before integrating or widening this route.
Recommended next decision: a controlled browser/CPU profiling pass using the same
fixtures, separating CPU work, worker startup and scheduling delays. Do not treat
these variable Node timings as a completed approved-browser p95 measurement. Any
kernel/dependency change or revised target still needs a concrete proposal and
user review. No reduced part ceiling or larger memory budget is assumed.

The user approved that profiling pass and requested a parallelism comparison.
The experimental comparison uses one or two independent single-threaded kernels,
not a changed kernel build. Two-worker experiments reserve 192 MiB per batch,
with retained data counted against the same 512 MiB estimate and 768 MiB sampled
RSS ceiling. The application remains single-worker. A production pool still needs
measured browser memory, accepted/candidate overlap and a reviewed integration
decision. CPU measurements use per-thread CPU time alongside wall time; benchmark
cases run sequentially to avoid competing with each other.

Verification after this feasibility pass: `npm run check` under Node 24.15.0 passed
scaffold validation, both typechecks, the production build, **40 Node tests and
56 Chromium browser tests** (1.3 min for browser tests). Existing bundle-size,
Emscripten browser-external and upstream Three.js diagnostics remain. The deliberate
missing-WebGL test exercises its error boundary. These passing correctness checks
do not turn the failed capacity probes into a supported 4000-part tier.

### Controlled CPU and parallelism investigation

The user approved profiling and asked whether multiple CPU cores could help.
The production editor and earlier batch probe used one single-threaded native
kernel at a time. The experimental probe now supports one or two independent
heaps, never shared native handles. This changes research tooling only.

The Node 24.15.0 single-worker run stopped after 416/512 parts at 120.03 s, with
29.69 s whole-process CPU time and 301,400,064 bytes peak RSS. Individual batches
showed large CPU/wall gaps: one used 1.66 s thread CPU over 22.92 s elapsed.
This establishes that CPU execution alone does not explain the earlier elapsed
times; it does not identify the OS scheduling/waiting cause. A subsequent two-worker
run completed 512 parts in 22.03 s, with 30.67 s process CPU and 456,327,168 bytes
peak RSS. Those differently scheduled runs are not a valid direct speedup ratio.

A separate production-built fixture ran in headed pinned Chromium at 1280×800.
Four sequential cases used worker counts 1/2/2/1:

| Workers | Parts | Elapsed | Maximum excess 50 ms timer delay |
| --- | --- | --- | --- |
| 1 | 512 | 23.640 s | 27.8 ms |
| 2 | 512 | 12.777 s | 16.6 ms |
| 2 | 512 | 12.812 s | 14.7 ms |
| 1 | 512 | 23.849 s | 30.8 ms |

All four produced the same ordered identity/placement/mesh digest and retained
4,175,926 bytes. The measured mean speedup is about **1.85×**. This is a repeatable
small comparison, not the required 5-cold/20-warm p95 qualification. Browser timing
includes fetching/compiling the same-origin WASM, templates, batch startup and
generation; it excludes the final comparison digest. The test has no editor/UI
mesh copies, accepted revision or neighbor-clearance pass. Browser native peak
memory remains unmeasured. Timer delay is not an input/cancel acceptance result.

Evidence: `artifacts/wall-art-layouts/batches-512-32-cut-w{1,2}.json` and
`artifacts/wall-art-layouts/browser-parallelism.json` (initial 512 comparison).
The script now includes the part count in report filenames to preserve comparisons.

The subsequent two-worker **4000-part** browser probe stopped at the original
120-second watchdog after **704 parts** (120.011 s). It retained 5,876,438 bytes;
the maximum excess main-thread timer delay was **4958.6 ms**. This indicates a
long-run responsiveness problem as well as a failed throughput gate. The timer
alone cannot distinguish OS scheduling, browser suspension, GC or other causes.
Evidence: `artifacts/wall-art-layouts/browser-parallelism-4000.json`.

Conclusion: two workers are a useful candidate, with a repeatable 512-part benefit,
but adding cores alone has not qualified the requested tier. Keep the application
single-worker and the 4000-part integration gate closed. The next bounded technical
step is a trace of the long-run stalls and measured browser native memory/overlap,
before proposing a production two-worker scheduler. Do not increase concurrency,
memory limits or the watchdog based on the small successful comparison.

Verification after profiling: scaffold validation, both typechecks, production
build and **40 Node tests passed**. The first full browser run passed 53/56, with
timeouts in two camera cases and development navigation. All five targeted
production/development reruns of those cases passed without code or timeout changes.
A second full gate passed 54/56 but timed out in different, existing 320/768 px
foundation cases. **The current full `npm run check` is therefore not passing.**
No assertion or timeout was weakened. The production bundle hashes are unchanged
by this research pass. Variable runtime remains unresolved; a passed targeted
rerun is not a substitute for a passing full gate. Retained second-run traces are
under `artifacts/wall-art-layouts/profiling-check-failures/`.

### Three-worker experiment approval

The user requested three workers and explicitly approved **768 MiB estimated
memory / 1 GiB measured whole-process memory** for this experiment. Keep the
120-second timeout and 4000-part target. Application limits and concurrency stay
unchanged pending review of the results. Each concurrent batch reserves 192 MiB;
three reservations leave 192 MiB for retained models and other estimated buffers.

The Node 24.15.0 512-part probe completed in 27.614 s, with 78.999 s process CPU
time and 599,310,336 bytes peak sampled whole-process RSS. Its ordered geometry
digest matches the completed two-worker Node run. These separately timed Node
runs do not establish that three is faster than two. The controlled browser
comparison uses 2/3/3/2 order under the same experimental limits. It additionally
samples this browser's process working sets plus the controller, rather than
claiming WASM capacity alone measures browser memory. Shared pages may be counted
twice, and periodic samples can miss transient peaks.

The initial measured browser comparison exceeded 1 GiB during its first two-worker
case (1,150,922,752 bytes summed working sets plus controller). This included Vite
compiler state retained by the probe process, so it is not a three-worker result.
The revised probe builds in a child process, waits for its exit, and uses a minimal
static server during profiling. This removes avoidable test-harness memory without
changing the approved limit or invoking forced garbage collection. The original
failure remains in `browser-parallelism-512-2-3-3-2.json`; new evidence uses the
`-isolated.json` suffix.

The isolated-build 512-part browser comparison completed all four cases:

| Workers | Generation time | Peak sampled browser + controller working sets |
| --- | --- | --- |
| 2 | 14.793 s | 933,470,208 bytes |
| 3 | 11.691 s | 961,482,752 bytes |
| 3 | 11.541 s | 967,540,736 bytes |
| 2 | 14.633 s | 948,379,648 bytes |

Three workers reduced mean time by about 21% (1.27× throughput). All four produced
the same ordered geometry digest as the earlier browser fixture. Timer excess was
12.4–17.7 ms. This is a synthetic 512-part checkpoint, not full layout, native
export, accepted/candidate/UI-overlap, cancellation or p95 qualification. Sampled
working sets include the dedicated browser and test controller, not unrelated
browser sessions; they remain a conservative aggregate rather than isolated native
worker memory. Evidence: `browser-parallelism-512-2-3-3-2-isolated.json`.

The subsequent **three-worker 4000-part synthetic run completed** in 84.555 s
(125 batches). It retained 38,523,348 bytes of meshes/snapshots/templates. The
sampled aggregate peak was 1,066,643,456 bytes (1017.2 MiB), only about 6.8 MiB
below the experimental 1 GiB cap. Maximum 50-ms timer excess was 17.5 ms. Ordered
geometry digest: `4608c1c88b2bfdfddd70b90e0ada9977286f1dee6fdfa299b3f2cc75456fe9a1`.
Evidence: `browser-parallelism-4000-3-isolated.json`.

This supports three workers as a throughput candidate. It does **not** qualify
the release: only one full-tier run was measured, actual previous accepted model
plus candidate and UI buffers are not present, and the probe does not include
layout clipping, cross-part clearance or full-tier exports. The small remaining
memory margin requires real overlap/export measurements and repeatability before
reviewing a production pool or changing release budgets. The older two-worker
4000 timeout remains evidence; the changed harness and system variability prevent
attributing the entire difference to the extra worker.

After the experiments, `npm run check` under Node 24.15.0 passed scaffold
validation, both typechecks, the production build, **40 Node tests and all 56
Chromium production/development tests**. Browser tests took 1.0 minute. No timeout
or assertion was weakened; the earlier timeout evidence remains recorded above.
`git diff --check` also passed. The existing bundle-size, Emscripten browser-external
and upstream/test-only Three.js warnings remain. No changes were committed or pushed.

### Retained-design gate — follow-up

The user requested continuation. The next experiment retains a completed synthetic
design's native snapshots and canonical meshes, plus independent CPU preview
position/index buffers, while generating its replacement. This tests actual live
buffers instead of the earlier doubled-byte estimate. It remains a lower bound:
no renderer, GPU allocation, normals, application shell or clearance pass is present.
The approved experimental 768 MiB estimate, 1 GiB sampled aggregate and 120-second
per-generation timeout remain unchanged. Reports use `-isolated-overlap.json`.

The 512-part smoke sequence completed twice in 12.518 s and 12.486 s. The second
job retained 512 accepted parts and 5,644,630 bytes of native snapshots/canonical
meshes/independent preview buffers. Both geometry digests matched the prior browser
fixture. Sampled aggregate peaks were 980,566,016 and 1,009,049,600 bytes. This smoke
run preceded the additional final acceptance-memory sample; it is not a full-tier
or renderer-overlap qualification.

The 4000-part sequence then reached the retention gate:

| Job | Result | Generation time | Peak sampled aggregate |
| --- | --- | --- | --- |
| Initial design | 4000 parts completed | 95.848 s | 1,052,749,824 bytes |
| Replacement with previous design retained | Aborted on memory limit; last reported progress 1920 parts | Last progress at 43.251 s | 1,079,369,728 bytes |

The previous design retained **52,669,860 bytes**, including **14,146,512 bytes**
of independent CPU preview position/index buffers. At the last progress event,
the candidate retained 16,886,319 bytes. The sampled peak exceeded the 1 GiB limit
by 5,627,904 bytes (about 5.37 MiB). Browser closure was the experiment's deliberate
memory guard; the exact completed count at closure is unknown. Do not interpret the
last progress count as a final native completion count. The initial model's geometry
digest matched the prior full-tier result. Its maximum timer excess was 18.1 ms.

Evidence: `artifacts/wall-art-layouts/browser-parallelism-4000-3-3-isolated-overlap.json`.
Sampling includes a final acceptance-memory measurement, but still cannot establish
the transient peak or isolate native worker memory. No renderer/GPU, actual layout
clipping, cross-part clearance or export allocations were present. Therefore this
failure blocks a fixed three-worker production policy even for this lower-bound
fixture. Large-export and 5-cold/20-warm qualification have not started.

Keep the existing budgets and accepted-model preservation contract. The recommended
next revision is a bounded investigation of reducing active batch concurrency when
a previous model is retained, with the same 4000-part/120-second limits. Such a
policy must prove both memory and throughput; it is not approved for application
integration by the earlier successful one-design benchmark. Do not discard the
accepted source, widen the limit or claim full-tier support from these results.

The user approved the next experiment ("yeah try that"): use the existing overlap fixture with
`LAYOUT_PARTS=4000 LAYOUT_OVERLAP=1 LAYOUT_SEQUENCE=3,2`. Generate the initial model
with three workers, then its replacement with two while retaining the initial
source and preview buffers. Keep the same 768 MiB estimate / 1 GiB sampled cap and
120-second job timeout for both. Compare ordered geometry and retention metadata.
Stop if either generation fails; passing this probe would permit repeatability and
export experiments, not production integration or a supported-tier claim.

After adding the final acceptance sample and explicit retained-part/preview checks,
the 512-part smoke sequence passed again: 12.398 s and 12.305 s, with sampled peaks
988,168,192 and 997,560,320 bytes. The second job retained all 512 previous parts
and the expected independent preview buffers; both geometry digests matched.
This verifies the updated probe's success path, not the failed 4000-part gate.

Verification after these changes: `npm run check` under Node 24.15.0 passed
scaffold validation, both typechecks, the production build, **40 Node tests and
56 Chromium production/development tests** (1.1 minutes). `git diff --check` passed.
Existing build/upstream/test-fixture warnings remain. The production bundle is
unchanged by this retention probe; no application pool or storage behavior was added.

### Three-then-two-worker retention result

The approved `LAYOUT_PARTS=4000 LAYOUT_OVERLAP=1 LAYOUT_SEQUENCE=3,2` probe
completed both jobs with the existing experimental limits:

| Job | Workers | Completed parts | Time | Sampled peak |
| --- | --- | --- | --- | --- |
| Initial design | 3 | 4000 | 83.098 s | 1,040,375,808 bytes |
| Replacement retaining the initial design | 2 | 4000 | 113.522 s | 1,044,348,928 bytes |

Both ordered geometry digests match the previous successful 4000-part result.
The replacement retained all 4000 previous parts: 52,669,860 bytes of native
snapshots, canonical meshes and independent CPU preview copies. Both jobs reported
16.5 ms maximum timer excess. This is not a cancellation acknowledgment measurement.
The replacement had only 6.478 seconds of timeout margin and 29,392,896 bytes
(about 28 MiB) below the sampled memory cap.

Evidence: `artifacts/wall-art-layouts/browser-parallelism-4000-3-2-isolated-overlap.json`.
This is one successful synthetic retention sequence, not p95 qualification. The
sampling limitations and absent renderer/GPU, layout clipping, clearance and export
allocations still apply. The next gates are repeated retained-design runs and
bounded large-export experiments. Production concurrency and memory limits remain
unchanged. No code changed for this run; the preceding 40-Node/56-browser shared
gate remains the latest application verification.

### Final worker-count experiment — investigation closed

The user requested one last higher-concurrency test, permitted 1.2 GB, and asked
to move on. The test used four workers for both jobs, retaining the initial
4000-part design during replacement. The sampled cap was **1,200,000,000 bytes**
(decimal GB), with a 1 GiB allocation estimate, unchanged 192 MiB per-batch
reservation and 120-second watchdog. This approval applied to the experiment.

| Job | Result | Time / last progress | Sampled peak |
| --- | --- | --- | --- |
| Initial design, four workers | Completed 4000 parts | 65.826 s | 1,176,952,832 bytes |
| Retained-design replacement, four workers | Memory guard aborted | Last reported 3200 parts at 53.566 s | 1,204,072,448 bytes |

The initial geometry digest matched the prior completed 4000-part probes. The
replacement retained the prior 52,669,860 bytes and reported 30,097,195 candidate
bytes at its last progress event. Its exact completion count at browser closure
is unknown. The peak exceeded the cap by 4,072,448 bytes; it is a failed gate,
even though the excess is small. Renderer/GPU, layout operations and export
allocations remain absent, and sampled working sets are not exact transient peaks.

Evidence: `artifacts/wall-art-layouts/browser-parallelism-4000-4-4-isolated-overlap.json`.
No further worker-count sweeps are planned. Use the demonstrated three-worker
initial / two-worker replacement strategy as the implementation candidate, with
bounded reservations and retained-source preservation. Resume the existing
geometry/export feasibility work; integrate a production pool only through the
approved capacity gates. This result does not increase application limits or
qualify the full layout suite. All earlier failed evidence remains retained.

Final-experiment verification: `npm run check` under Node 24.15.0 passed scaffold
validation, both typechecks, the production build, **40 Node tests and 56 Chromium
production/development tests** (1.7 minutes for browser tests). Existing build and
upstream warnings remain. The application bundle is unchanged by the probe.

### R3 disk-backed export checkpoint

The user requested continued implementation and a PR **only when complete**.
R3 now has an isolated browser fixture, bounded streamed 3MF output, and OPFS
leases with cross-tab ownership and a shared 2 GiB output reservation limit.
Files remain available until explicit release after download; later explicit
export work reclaims abandoned jobs. No application storage path has changed.

Verified in Chromium 156 and Firefox 157 with disposable persistent profiles:

- Native STEP fragments download as a single file with cylindrical surfaces and
  part names. The independent native-reader fixture remains in the Node tests.
- Streamed 3MF downloads and loads in the independent Three reader with exact
  millimeter bounds and both nonzero placements. Orca `--info --arrange 0` reports
  both tetrahedra manifold. Its existing default-profile exclusion diagnostic
  remains; this CLI rejects STEP input, so STEP evidence uses the native readers.
- Cancellation and output-bound failures release file handles before cleanup.
  Quota denial, live-tab protection, reservation conflicts and closed-tab cleanup
  pass. Portable development-browser regressions cover cancellation and leases.
- A **256 MiB** byte fixture downloads with an exact streamed SHA-256 check in both
  browsers. Chromium's sampled browser/controller peak was **850,567,168 bytes**.
  This is a storage/download test, not a geometry capacity claim. Firefox memory
  was not measured. Evidence: `artifacts/wall-art-layouts/disk-exports/qualification-persistent-1-bytes268435456-both.json`.
- Chromium assembled **4000 repeated native fragments / 7,780,000 entities** into
  a **416,049,122-byte STEP file in 49.3 seconds**, downloaded it, and checked the
  stream without materializing the complete file in JavaScript. The sampled peak
  through its subsequent checks was **912,785,408 bytes**. This run later failed an
  orphan-cleanup test assertion, after the large export had completed. Explicit
  awaited cleanup polling fixed that harness issue; both browsers then passed the
  lifecycle checks with the small native fixture. Keep the original full-run
  failure in `qualification-persistent-2000.json`, rather than labeling it all-pass.

Earlier private-context and byte-array automation runs exceeded the memory cap.
They exposed unsuitable test conditions: private storage need not be disk-backed,
and serializing native byte arrays through automation inflated controller memory.
The corrected fixture fetches bounded fragments directly in the worker and runs
native preparation/build in child processes which exit before measurement. Old
failure evidence remains in the same artifacts directory. No memory limit was
raised. A transient sampler failure from disappearing process IDs was corrected by
filtering the current process list against the dedicated browser's known IDs.

These results allow the remaining headless geometry work to proceed. R4 still
requires actual distinct layout solids, restoration/writer costs, accepted model
and renderer overlap, repeated timings, selected full-size exports and cross-batch
clearance. Repeated source fragments are not a substitute for those checks. The
editor and application export path remain v1 until that gate passes.

### T2/T3 headless geometry checkpoint — real capacity gate failed

The implementation now contains pure lattice enumeration, native built-in outlines,
clipping/insets, component metadata, X-only relief, physical identification and
full-solid clearance helpers. `generate-v2.ts` builds one canonical part from a
trusted internal base contour. Aggregate budgets, batch retirement, atomic model
acceptance and the editor connection remain coordinator work, not a completed v2
application route.

Small-fixture evidence covers:

- All 20 outline/layout combinations with both boundary settings, analytical
  outline areas at extreme aspect ratios, a larger-neighborhood Voronoi oracle,
  stable IDs/numbering, area/span boundaries and explicit exclusions.
- Flat solids across all families; tapered solids at 80×120 mm and ratio 0.99,
  native validity, closed meshes, analytical volume within 0.01%, and native
  assembly clearance. Each tapered family runs in a fresh heap. A retained narrow
  hexagon/triangle fixture at ratio 0.8 correctly fails the 1.2 mm top requirement;
  flat generation of that same base succeeds. This is not full parameter coverage.
- Native face offsets avoid the pinned drawing helper's reversed tall-ellipse
  offset. Internal face snapshots preserve vertex tolerances. Stored 2D contours
  transform face-local UV coordinates into assembly XY, tested with translated,
  rotated and reversed faces.
- Nonuniform transformation of an elliptical offset returns no curve in the
  pinned helper. The taper path converts only offset curves to native splines,
  requiring a successful native approximation and maximum reported error ≤1e-7 mm,
  bounded at 200 segments/degree 8. Loft bases retain original native wires. The
  affinity axis is +Y because OCCT scales perpendicular to that axis; regression
  checks explicitly require changed X and unchanged Y dimensions.
- Physical numbers 1/6/9/10/99/100/999/1000/4000 with the mark enabled/disabled:
  independent polygon-union pocket volumes, unchanged source solids, closed
  meshes, underside text direction and the physical +Y arrow. Small fixtures
  prove map-only retention, size reduction, disabled engraving, floor rejection,
  operation-budget failure and a number that fits only after disabling the arrow.
- Clearance grid candidates match a brute-force bounds oracle. A 4000-item
  separated-bounds fixture uses no native pair checks. Native boxes below/above
  0.81 mm and overlapping solids verify the final distance guard.

The fitter tries the area centroid then a deterministic 3×3 bounding-box grid,
top-to-bottom and left-to-right. Heights use `5 + n×0.05` mm. Accepted placements
require native containment and 1.2 mm boundary distance; glyph unions are retained
only within their native batch. Full curved/nonconvex span certification, largest
requested-height behavior from span bounds, interior-anchor fixtures and reviewed
glyph/contour images remain open. Small passing fixtures do not close T2/T3.

The real browser probe uses a 1600×800 mm rectangle/square layout at pitch 50,
producing 512 distinct numbered parts. It runs native partitioning, relief,
engraving, validation, shared meshes and compressed snapshots in batches of 32,
using the fixed three-worker initial candidate and shared compiled WASM. It checks
clearance after all parts exist. The 120-second watchdog, 768 MiB reservations and
1 GiB sampled browser/controller cap remain unchanged. This is a new real-geometry
gate, not another worker-count comparison.

| Real 512-part attempt | Last reported completed parts | Last progress time | Sampled peak | Outcome |
| --- | ---: | ---: | ---: | --- |
| Per-part glyph unions | 32 | 3.323 s | 1,206,218,752 bytes | Memory abort |
| Batch-owned unit glyph templates | 384 | 11.032 s | 1,077,116,928 bytes | Memory abort |

The second result is **not** a completed 512-part model. Last progress does not
describe every worker's in-flight work. It retained about 4.4 MB of reported
candidate data when last observed; the sampled whole-process peak also includes
native heaps, JavaScript, browser processes and controller memory. Sampling is
about once per second and can double-count shared pages; it is not an exact peak.
Both failures occur before a previous accepted design, renderer/GPU buffers or
exports are present. Neither failure changes the application limits or qualifies
the synthetic 4000-part result as a real editing capacity claim.

Evidence:

- `artifacts/wall-art-layouts/real-512-2026-11-02T21-54-00-151Z.json`
- `artifacts/wall-art-layouts/real-512-2026-11-02T21-57-10-472Z.json`

The existing stop-on-failed-tier gate now applies to real geometry. Review the
native allocation/retention strategy before editor integration. Worker-count
investigation remains closed; no smaller release tier or larger application
memory cap is implied. The user's PR request remains conditional on completion.

Checkpoint verification: `npm run check` under Node 24.15.0 passed scaffold
validation, both typechecks, the production build, **54 Node tests and all 58
Chromium production/development tests**. Node tests took 69.7 seconds; browser
tests took 1.1 minutes. The application still builds the v1 route.

An earlier complete run passed all Node tests but timed out in the existing
development navigation journey (57/58 browser tests passed). The trace showed
successful navigation actions with cumulative delay, not a failed state assertion.
The unchanged targeted case passed in 11.4 seconds, then the complete gate passed
with that case at 5.5 seconds. No timeout, retry or assertion was relaxed. Retained
failure evidence is in `artifacts/wall-art-layouts/check-navigation-timeout/`.
The passing regression gate does not override the separate real-capacity failures.
