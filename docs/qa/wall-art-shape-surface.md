# wall-art-shape-surface

[Plan](../plans/wall-art-shape-surface.md) · [Tasks](../tasks/wall-art-shape-surface.md)

## P6 Windows console qualification

2026-12-23, `30e8555` plus batch glyph reuse and parallel STEP verification.
The [separate console procedure](../guides/debugging.md) passed the six
previous failures serially, then `npm.cmd run check:awake` passed scaffold,
type checks, build, 190 Node (424 s) and 90 browser tests (4.5 min).
Local `artifacts/p6-window{,-gate}.log`. No affinity or power override.
The same production probe measured 11.98 s in a separate process and 45.85 s
directly in the background terminal after the gate. Launch context matters;
the exact Windows scheduling mechanism remains unresolved.

Separate console `node scripts/qualify-shape-surface-app.mjs` on the gate build:
`artifacts/wall-art-shape-surface/application-2026-12-23T07-03-08.625Z/`.
100 parts cold/warm/replacement 10.68/15.32/15.29 s; STEP/STL/3MF exports
9.08/0.72/0.99 s. Cancellation acknowledged in 72.26 ms. Sampled peak across
157 samples: 1,683,984,384 of 2,000,000,000 bytes. Sampling can miss spikes;
no separate 3MF sample. One 512-piece wave completed in 83.33 s. Dense Spiral
and Random rejected safely at operation and batch limits. The measured starter
remains 100 parts; 4,000 is a hard ceiling. Prior slicer evidence below applies
to its original fixtures. No new physical print.

## Starter recheck 21395a3

2026-12-22, Windows, Node 26.12.1. This run blocked P6 (AC-8 and dependent
browser journeys). Application and native test sources at that revision
were unchanged since `4abcebc`.

- `node --test --test-concurrency=1 tests/wall-art-footprint-native.test.mjs`:
  five 30 s outline timeouts, including Spiral. The awake request alone left
  four failures. With awake and temporary process affinity `0x555`, all six
  passed in 132.47 s. Timing depends on execution conditions; this does not
  identify a specific Windows power or scheduling cause.
- `npm.cmd run check:awake` with that mask passed scaffold, typechecks, build
  and 189 Node tests (1,341.24 s). Browser: 73/90 passed. All 17 failed again
  with `npx.cmd playwright test --last-failed --workers=1` without the mask.
- Open `/` in a fresh headless Chromium against the production preview. In a
  separate single-page probe the default starter displayed `Generation exceeded
  120 seconds` after ten worker starts. The diagnostic shell later timed out.
  This confirms a startup failure, not the cause of every browser failure.
  A second probe recorded worker dispatch times from navigation: partition at
  11.0–14.4 s, three 16-part batches at 16.7 s, then three at 66.6–72.3 s.
  The watchdog fired before the last four parts were dispatched. Next isolate
  native part processing versus host scheduling on the qualification profile.

- `npx.cmd playwright test tests/browser/wall-art-core.spec.ts:174 --project=production --workers=1`
  still missed `Model ready.` at 30 s with launcher affinity `0x555` and
  AboveNormal priority (`artifacts/phase03-p6-focused.log`). This browser
  assertion alone does not establish a 120 s application timeout.

Local logs: `artifacts/phase03-21395a3-{focused-awake,focused-affinity,focused-combined,gate,browser-serial}.log`.

### P6 part cost — 30e8555, 2026-12-22

Local Node diagnostics, Windows, Core Ultra 9 185H. `artifacts/p6-part-profile.mjs`
timed production parts batches for cells 17–32 after partition. Three v3 starter
runs took 14.01/15.94/11.03 s. Pooled time: identification 37.8%, solid
construction 34.3%, mesh and checks 21.7%, field 0.7%, remainder 5.5%.
V2 defaults took 5.92/2.97 s, v3 straight sides 12.39/6.87 s, v3 engraving
depth zero 11.45/8.25 s. Curved starter: 17,144 triangles versus 2,056 for
straight sides or v2. These are distinct outputs, not equivalent replacements.

`artifacts/p6-lanes.mjs` used fresh production batch workers for six fixed
16-part batches, excluding partition, clearance and UI. In order, 3/1/2/3
lanes took 225.22/247.08/224.92/37.42 s with matching per-batch triangle counts.
These are offline timings, not runs of the application watchdog. Same-lane
variation prevents a scaling conclusion. Capture worker CPU versus elapsed time
and processor frequency in slow and fast runs before changing concurrency.

### P6 batch engraving fix

2026-12-22, working tree on `30e8555`. Generator 3 now shares digit templates
within each native parts batch. `artifacts/p6-repeat.mjs` ran cells 17–32 three
times per version after partition, fresh kernel per batch, same process per version.
All serialized part records matched, including archives. Counted operations fell
4,541 → 3,348; triangles stayed at 17,144 and WASM at 208,732,160 bytes.

| Version | Wall seconds | Generating thread CPU seconds |
|---|---|---|
| Before | 31.44 / 41.46 / 61.50 | 6.55 / 5.95 / 6.56 |
| After | 89.49 / 11.50 / 13.13 | 6.48 / 6.38 / 4.91 |

Even a standalone 500M-iteration integer loop (six runs) took 9.12–16.58 s
wall versus 3.63–6.72 s thread CPU. No reliable elapsed speedup or isolated
cold-start cause. Next: trace scheduling and waits during production startup.
`npm.cmd run check:awake` (launcher affinity `0x555`) passed build, type checks
and 190 Node tests including AC-8 shared versus isolated archive equality.
71/90 browser tests passed; readiness timeouts persist (`artifacts/p6-glyph-gate.log`).

### P6 Windows scheduling check

Same working tree and 16-part benchmark, 2026-12-22. `artifacts/p6-state.ps1`
sampled the Node main thread externally. First parts batch per launch:

| Launcher affinity | Wall s | Thread CPU s | Subsequent batches, wall s |
|---|---:|---:|---|
| Default | 142.37 | 9.52 | 19.97 / 20.22 |
| Process-only `0x555` | 14.97 | 9.72 | 9.72 / 9.65 |
| All 22 restored | 91.68 | 8.58 | 19.48 / 21.78 |

During seconds 13–149 of the first process, 340 samples were Ready, 27
Running, 8 Unknown and none Wait. Samples are irregular, not elapsed-time
fractions. Scheduling delay is evident; core parking and competing processes
are possible contributors. The measured launcher job reported no CPU rate cap.
Local `artifacts/p6-samples-{0,1365,4194303}.csv`. Check browser workers
separately before attributing the production timeout to this mechanism.

### P6 Chromium scheduling and power comparison

2026-12-22, same working tree on `30e8555`. Five fresh headless Chromium
launches against the production build, default Generator 3 Wave starter.
Balanced base plan; original Best performance overlay restored after each
Balanced trial. Affinity applied to the launcher only for the test process tree.

| Mode | Logical CPUs | Navigation to ready | Dedicated worker Ready samples | CrossDeviceService CPU s |
|---|---:|---:|---:|---:|
| Best performance | 22 | 120 s generation limit | 721/827 | 208.36 |
| Balanced | 22 | 120 s generation limit | 935/1196 | 223.53 |
| Best performance | 6 (`0x555`) | 53.31 s | 172/273 | 61.27 |
| Balanced | 6 (`0x555`) | 55.47 s | 416/554 | 108.05 |
| Best performance | 22 | 120 s generation limit | 382/467 | 196.09 |

Both successes showed 100 parts at 497.50 × 497.50 × 58.43 mm. Neither met
30 s readiness. Ready means runnable; irregular samples across dedicated
threads do not measure elapsed fractions. CrossDeviceService led background
CPU use among processes present at both endpoints. It remained active throughout;
its causal contribution is unknown. Keep three initial workers. No evidence
that GPU work would resolve scheduling delays. Local diagnostics:
`artifacts/p6-browser.{ps1,mjs}`, `artifacts/p6-browser-*.csv` and `*-load.txt`.

After stopping CrossDeviceService with permission, a fresh Best performance
run on all 22 logical processors reached the 100-part preview in 40.24 s
(`artifacts/p6-browser-stopped.csv`). The process was still stopped afterward.
One run cannot establish causation. The 30 s readiness check remains unmet.

### P6 post-stop verification

2026-12-22, same working tree. Without diagnostic sampling, production
`wall-art-core.spec.ts:174` passed twice with the original 30 s readiness
assertion (`artifacts/p6-post-stop-ready.log`). `npm.cmd run check:awake`
with default affinity passed 188 Node tests; continuous assembly and spiral
export hit 120 s before browser tests ran (`artifacts/p6-post-stop-gate.log`).
Serial focused rerun with process-only `0x555`: assembly passed in 116.47 s,
spiral timed out again. `node --import ./artifacts/p6-stage.mjs --test
--test-name-pattern='production spiral' tests/wall-art-v3-runtime.test.mjs`
with default affinity measured 58.97 s building four parts (56.17 s thread
CPU), 1.20 s writing STEP and 16.98 s for native reimport and checks.
The independent reader stage had about 42 s left and did not finish. A second
profile measured 0.135 s for initialization. The test timed out inside
`ReadStepFile`, before independent geometry assertions. No invalid output was
reported, but verification is incomplete.

### P6 parallel STEP verification

2026-12-23, working tree on `30e8555`. The independent reader loaded the exact
1,797,814-byte spiral fixture in 35.85 s (four meshes). The sequential test
passed once in 113.06 s after the timeouts. The export fixture now runs one
independent STEP reader alongside native reimport on the same bytes. Both
must pass within the existing deadline, with the same mesh and bounds checks.

Focused spiral export and continuous assembly passed in 96.39 s and 88.40 s.
`npm.cmd run check:awake` passed 190/190 Node tests (spiral 89.22 s, assembly
88.01 s), then 78/90 browser tests. `npx.cmd playwright test --last-failed
--workers=1` passed 6/12. All six remaining failures waited for `Model ready.`
See local `artifacts/p6-reader-gate.log` and `artifacts/p6-reader-serial.log`.

### P6 native operation profile

2026-12-23, 30e8555 with the batch glyph and STEP reader changes. Local
`artifacts/p6-native-cost.mjs` instrumented three 16-part runs (17–32).
Of 26.49 s elapsed, native fuses took 7.34 s (27.7%), engraving cuts 3.63 s
(13.7%), and translations 0.046 s (0.17%). These are elapsed times in a
single worker, not browser CPU shares. Seven distinct heights yielded 16
distinct height/local face archive pairs in a separate probe.

Rejected a same-frame clone and validation reuse experiment: serialized
parts changed despite equal triangle counts. After rollback `node artifacts/p6-repeat.mjs`
matched the saved parts three times (3,348 operations, 17,144 triangles;
7.62–15.70 s elapsed, 5.81–7.49 s thread CPU).

`npx.cmd playwright test --last-failed --workers=1`: all six missed `Model ready.`
at 30 s (`artifacts/p6-native-focused.log`). `npm.cmd run check:awake` stopped
before browsers: 189/190 Node passed, continuous ring fixture timed out at
30.11 s (`artifacts/p6-native-gate.log`). Isolated `continuous ring tops`
passed all four outlines (53.51 s total; separate per-fixture deadlines).

### P6 browser startup trace

2026-12-23, same working tree. All six serial failures occurred on the first
`Model ready.` after navigation. Production core lines 147 and 175, layouts
line 73 in both builds and development layouts line 122 showed 48/100 parts.
Production layouts line 122 showed 96/100. These counts reflect completed
batches, not a stall at an individual part (`artifacts/p6-ready-snapshots.txt`).

Fresh Chromium sessions, elapsed seconds from navigation, one run per build:

| Build | Start parts | 48 done | 64 done | 96 done | Ready |
|---|---:|---:|---:|---:|---:|
| Production | 2.29 | 18.55 | 30.55 | 31.87 | 33.40 |
| Development | 4.58 | 22.29 | 45.69 | 47.26 | 50.64 |

A separate instrumented development run (`artifacts/p6-browser.mjs`,
`artifacts/p6-part-dev.log`) summed elapsed times inside 100 `buildPartV3`
calls: planar solid construction 38.1%, identification 38.0%, mesh and checks
21.8%, preparation 0.9%, other 1.2%. These overlapping worker measurements
are not percentages of navigation time. No single failed part was observed.

## Integrated production qualification — 2026-11-10

P3–P5 now run in the application. The accepted capability algorithms are typed
production modules; historical native test helpers re-export those modules. V3
uses explicit version dispatch, actual native/field work counters, final-solid
identification and archived STEP ownership. Surface part batches use at most 16
items; the other stages retain their 32-item upper bound. A 32-item curved starter
batch exceeded its fixed native-memory reservation. Smaller fresh heaps resolve
that failure without changing geometry, meshing or the aggregate limits.

Files use exact 3/3 tags and both seeds. Direct v1/v2 upgrades hold the original
revision and bytes until confirmation, match topology-based identities, and release
source provenance after confirmation. Controls retain raw numeric text, including
lossless ratio/percentage conversion and editable inactive settings. The numbered
plan exposes Map-only ID reasons and receives keyboard focus from its review action.

Production evidence is in
`artifacts/wall-art-shape-surface/application-2026-11-10T14-44-43.111Z/`.
`scripts/qualify-shape-surface-app.mjs` used the actual built editor, a persistent
Chromium profile and explicit leased downloads. Environment: Intel Core Ultra 9
185H, 22 logical CPUs, 33,752,997,888 bytes RAM, Windows 10.0.26200, Node 26.12.1,
Chromium 156.0.8078.4, pinned Replicad/OpenCascade 1.1.0. The report records the
kernel identifier and SHA-256 of the built index, which references hashed bundles.

| Measured action | Time | Sampled aggregate peak |
| --- | ---: | ---: |
| Cold 100-part starter | 20.68 s | 1.489 GB |
| Retained warm starter | 27.60 s | 1.344 GB |
| Retained minimum-relief edit, 20→21 mm | 28.52 s | 1.346 GB |
| Accepted STEP download | 16.86 s | 1.246 GB |
| Accepted STL download | 1.20 s | No sample during this short stage |
| Accepted 3MF download | 2.07 s | 1.162 GB |

The starter's actual bounds are 497.50 × 497.50 × 58.43 mm; the height edit reaches
59.43 mm. These are measured cell-mean heights, not forced analytic extrema.
The complete run peaked at 1,627,226,112 sampled bytes over 230 samples. The Windows
sampler includes Chromium working sets and controller RSS; shared pages can be
counted twice and samples do not establish an exact transient peak. The first
report records zero for the unsampled STL stage; the script now emits `null` for
that condition. Zero is not a memory-use claim.

Retained-design stress attempts preserve the failed evidence:

- 512 curved-side Wave parts exceeded the unchanged 120-second watchdog.
- A 2000×2000 triangular, density-12, 16-arm continuous Spiral attempt also timed out.
- A nonconvex irregular density-12 continuous Random attempt rejected at part 11
  under its native-batch memory reservation, after 24.36 s.

All three retained the previous accepted definition byte-for-byte and kept it
exportable after explicit recovery. Cancellation acknowledged in 120.64 ms with
the same accepted bytes. These results qualify bounded failure and source retention,
not a 512/4,000-part throughput tier. The approved limits remain unchanged.

Reviewed captures cover 1280 px and 320 px in both themes, forced colors, and genuine
Chromium 200% page zoom. At zoom 2, CSS width changed from 1280 to 640 and DPR doubled.
An additional genuine-zoom keyboard journey passed in both themes: numeric/range
controls, planar/blend changes, collapsed invalid-seed recovery and Map-only part
lookup. Its `zoom-keyboard.json` records the same width/DPR checks and focused-control
bounds; `zoom-keyboard-*.png` and `zoom-map-only-*.png` retain the views.
The existing document/panel scrolling and horizontally scrollable camera actions
remain intentional. The static design detector reported no regex findings in its
four input files; it did not run parsed-page contrast rules. Physical touch and
screen-reader behavior remain unverified.

The first integrated gate and browser failures are retained in
`artifacts/phase03-integrated-check-1.log`, `phase03-native-recheck.log`, and
`phase03-browser-check-{1,2}.log`. The isolated Spiral reader now passes using the
existing 500,000-triangle **independent-reader** ceiling and exact collapsed-triangle
normalization. Canonical generation remains capped at 100,000 triangles per part.
An imported spline's unmeshed native control-hull box is checked for containment;
independent tessellated bounds still must match actual placement. Two early native
timeouts passed in isolation; no universal cause is claimed. The second browser
run passed 82/84 tests; its two remaining expectations used the old starter height
for a fresh v3 design. That old-version reader journey now explicitly loads v1.

The exact 100-part files downloaded by that production run also passed native
Replicad STEP import, independent occt-import-js STEP import, Three STL/3MF readers,
and OrcaSlicer 3MF-to-STL re-export. All readers found 100 valid parts in their
assembly positions. The largest independent mesh-reader volume difference was
0.03812%; native aggregate volume differed from the canonical mesh by about 0.04055%.
The isolated reader took 37.11 s and sampled 1,341,161,472 bytes process RSS.
Evidence: `integrated-readers.json`, `independent-3mf.json`, and the 100
`obj_*_Part-*.stl` outputs beside the downloaded files. Orca reported an exclude-area
diagnostic; the check validated the actual output files, not its exit code alone.

The second shared-gate log contains native timeouts and the harness reported its
command cancelled by the server restart. A third attempt was interrupted and ended
with a Windows console-pipe error. Both logs remain available; neither is passing
evidence.

### Completion gate — 2026-11-10

`npm run check:awake` passed in `artifacts/phase03-integrated-check-4.log`:
scaffold validation, both typechecks, production build, **188 Node tests** (zero
failures/cancellations, 640.39 s), and **90 browser tests** (both development and
production, 5.7 minutes). This is the ordinary shared gate with a temporary Windows
keep-awake request; no fixture deadline or geometry limit was increased.
After this gate, the remaining old “Blade pattern” availability label was corrected
to “Wall-art surfaces”. The final `npm run build` passed
(`artifacts/phase03-final-build.log`), and `git diff --check` passed. This final edit
changed copy only; the full native/browser suite was not repeated for it.

P3–P7 are complete under the accepted bounded-generation contract. The acceptance
table below records the evidence for AC-1–11 and ST-1–4. The measured starter,
independent exports, source retention and bounded failure cases pass. Large-design
throughput, physical printing, physical touch and screen-reader behavior are not
qualified by these checks. No publication, merge or deployment is part of this handoff.

### Integrated acceptance evidence

The table maps the owning spec to runnable checks and retained review evidence.
The final shared-gate result below is separate from individual qualification runs.
Paths in the test column are relative to `tests/`; native comparison helpers now
exercise the typed production construction modules.

| Acceptance | Evidence |
| --- | --- |
| AC-1 — Seven fields | `wall-art-shape-surface.test.mjs` pins field values, family character, inactive controls, density/seed boundaries and arms 1–16. `wall-art-v3-runtime.test.mjs` independently reads each family's actual final native/mesh exports. The accepted P2 package contains the matched native family views. |
| AC-2 — Physical scale and rotation | Pure field tests cover square/wide/tall panels, shorter-side transitions, uniform and one-axis resizing, actual counterclockwise rotation, circular radial fields and unchanged fixed-XY values under layout/outline changes. Reviewed P2 fixtures supplement these analytic checks. |
| AC-3 — Top modes | Moment, contour-plane, surface-mode and continuous-footprint suites check actual area means, sloping planes, continuous caps and intermediate blends. P2 includes native mode comparisons; the browser journey checks 0/50/100% and advanced planar controls. |
| AC-4 — Starter and side profiles | The production profile measures the actual 100-part starter and its height replacement. P2 reviews curvature 1/2.2/4; domain and planar-native regressions cover fractional curvature, including values between 1 and 2. Bounds and exports retain the measured heights rather than fabricated analytic extrema. |
| AC-5 — Plinth and identification | Bare/identified-footprint suites check material rejection, residual-floor thresholds, omitted paired cuts, anchor coordinates and native-operation failures. The browser loads real invalid and Map-only candidates and verifies retained source bytes, export availability and focused part lookup. |
| AC-6 — Shared export geometry | Seven-family final-solid round trips plus the exact production 100-part downloads pass native and independent STEP, STL and 3MF readers. Orca's 100 re-exported STLs preserve valid mesh geometry and assembly placement. P2 also covers planar/curved and Map-only examples. |
| AC-7 — Controls and recovery | `browser/wall-art-shape-surface.spec.ts` covers keyboard ranges/numeric entries, preserved manual precision, conditional controls, advanced recovery and both themes at 320 px. Reviewed desktop/mobile, forced-color and genuine 200% captures are beside the production report. Assistive-technology and physical-touch testing remain unverified. |
| AC-8 — Bounded work and retention | `wall-art-v3-runtime.test.mjs` charges work before native requests/evaluations and checks per-part/job bounds. Runtime/race/storage suites cover cancellation, stale results, export ownership and cleanup. The production profile records CPU/RAM/browser/kernel/build, cold/warm/replacement/export memory, three safely rejected complexity attempts and 120.64 ms cancellation. It establishes no 512/4,000-part throughput tier. |
| AC-9 — Explicit upgrades | V3 file/identity and runtime tests check minimal-change proposals, topology correspondence, unconfirmed source retention and source-provenance release on confirmation. Browser cases cover direct v1/v2 preview, cancel, confirm, saved replay and original-file reload by keyboard at 320 px in both themes. |
| AC-10 — Versioned reproduction | V3 file/draft suites check exact version pairs, required keys, stable serialization/digests, original-version behavior, numeric precision, malformed/oversized files and inactive invalid values. Real native/runtime and browser round trips verify generated/exported results and failed-candidate retention. |
| AC-11 — Independent seeds | Field and file suites pin separate random streams, endpoint/type checks, inactive values and fixed-XY independence. Browser journeys keyboard-edit unequal layout/surface seeds, recover an invalid surface seed and preserve both through actual JSON transfers. |
| ST-1 — Select and tune | AC-1/2/3/11 checks jointly cover every family, arm count, seed and conditional field setting. |
| ST-2 — Valid shaped CAD | AC-4/5/6/8 checks jointly cover native construction, final-solid identification, independent exports and bounded failure. |
| ST-3 — Explain and recover | AC-7 browser journeys exercise the real conditional controls and real invalid/Map-only geometry; physical touch and screen readers remain outside the verified evidence. |
| ST-4 — Deliberate upgrade and replay | AC-9/10/11 checks join exact old-version dispatch, one direct confirmation, source retention, saved replay and independent seed ownership. |
