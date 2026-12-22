# wall-art-shape-surface

[Plan](../plans/wall-art-shape-surface.md) · [Tasks](../tasks/wall-art-shape-surface.md)

## Starter recheck 21395a3

2026-12-22, Windows, Node 26.12.1. P6 blocked (AC-8 and dependent browser
journeys). The qualification below describes its original run. Application and
native test sources are unchanged since `4abcebc`.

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
