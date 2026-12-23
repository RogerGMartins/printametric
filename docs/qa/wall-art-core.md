# wall-art-core

[Plan](../plans/wall-art-core.md) · [Tasks](../tasks/wall-art-core.md)

T1–T6 implemented and locally verified. Original gates below describe their recorded revision.

## Implementation checkpoint — 2026-11-02

T1–T6 are implemented. Build performed the work directly, including the assigned
tests. No delegation, commit, push, deployment or hardware print was performed.
After this implementation handoff, the user accepted the result ("looks good")
and requested `/pr`. That authorizes the feature commit, push and PR; it does not
authorize merge, deployment or the next phase.
The initial fixed pattern and approved limits are unchanged. Later phases still
require their own active decision review and plan approval.

### Acceptance evidence

| Acceptance | Local result and evidence |
| --- | --- |
| AC-1 | Pass: default 100 valid blades, stable IDs, 497.5 × 497.5 × 30 mm actual bounds; Node and browser first visit |
| AC-2 | Pass: field boundary matrix, non-step values, analytical geometry, zero relief and ratio endpoints in `tests/wall-art-core.test.mjs` |
| AC-3 | Pass: exact keys/types/finite ranges, synthetic 128/129 counts, reduced-budget CAD sentinel and minimum-width estimator checks |
| AC-4 | Pass: one canonical tessellation; independent STL/3MF readers; native STEP reimport retains a cylindrical face, two solids and unequal nonzero placements |
| AC-5 | Pass: millimeter calibration and counts in independent readers; OrcaSlicer imports and no-arrangement 100-part 3MF-to-STL round trip preserve each placement within 0.01 mm |
| AC-6 | Pass: controlled worker tests pin revision/format across queued edits; actual browser downloads for all formats and JSON; no download on editing/camera/navigation |
| AC-7 | Pass: latest-only queue, duplicate Enter/blur, stale epoch, cancellation, crash, fake-clock watchdog and STEP-worker retirement tests; repeated native/browser export cycles |
| AC-8 | Pass: strict version/UTF-8/depth/1 MiB JSON boundary tests; browser rejected import preserves the accepted model; actual editable save/load |
| AC-9 | Pass for keyboard/browser scope: both themes, 320 px and desktop, genuine 200% page zoom, error focus, camera actions and dialogs. Screen-reader and physical-touch behavior remain unverified. |
| AC-10 | Pass on the recorded desktop: measured cold/warm generation, cancellation acknowledgement, bounded repeated exports, timeout and missing-WebGL/kernel recovery checks |

The executable inventory is `tests/support/wall-art-cases.mjs`; the guard test
checks its active parameter and named-test references. These results do not claim
every future suite option, physical strength, or mobile performance qualification.

### Checks and measured profile

- `npx --yes --package=node@24.15.0 -c "npm run check"`: scaffold validation,
  both typechecks, production build, **30 Node tests and 48 Chromium tests passed**.
  Browser tests covered both production and development, including StrictMode.
- Ubuntu under WSL, Linux x86-64, official Node 24.15.0 (download SHA-256 verified):
  the then-current eight core/worker/inventory tests passed, including native CAD
  and independent exports. Windows ran the later STEP-retirement test as well.
  Full Linux browser CI has not been run or published in this session.
- Performance host: Windows 11 Home 10.0.26200, Core Ultra 9 185H, 16 physical
  cores / 22 logical processors, 32 GiB RAM. Headed Chromium 156.0.8078.4,
  1280 × 800 CSS px, verified Intel Arc D3D11 renderer (not the installed RTX GPU
  or headless SwiftShader). Five fresh-context cold-ready runs: 1.034–1.188 s.
  Twenty warm runs per profile: p95 **204.9 ms default**, **213.5 ms worst profile**
  (100 parts, relief 120, base 40, ratio 0.1). Cancel acknowledgement: **61.9 ms**.
  Fresh-context timings include local asset loading/init; they are not a WAN test.
- `node scripts/qualify-wall-art.mjs`: 20 isolated native generation/export cycles
  passed with first/last WASM capacity 104,857,600 bytes. The browser qualifier also
  passed 20 actual STEP downloads with worker restoration between them. The budget
  includes tracked buffers and WASM capacity; it is not a total browser RSS claim.
- Chromium 156.0.8078.4 and Firefox 157.0 passed 12 theme/size combinations at
  1280/768/320 px, drawer lifetime, error recovery and support journeys. Genuine
  Chromium page zoom was 2: CSS viewport 1256 × 801 became 628 × 400 and DPR 1
  became 2. Both themes passed keyboard/dialog checks.
- Screenshot review covered desktop/mobile and both themes. Headed Intel captures
  confirm the model remains visible above the open drawer. Headless full-viewport
  captures sometimes omit the partially covered WebGL layer even though its buffer
  and clipped screenshot contain the model; use the headed captures for visual
  signoff. The portable regression checks composited model pixels above the drawer.

Local evidence is in ignored `artifacts/wall-art-core/`: `browser-qualification.json`,
`resource-cycles.json`, `slicer-verification.json`, `headed-*-open.png`, browser size
captures, zoom captures and the three starter exports. No artifact is needed by CI.

OrcaSlicer reports manifold input. Run its export with `--arrange 0` because its
default CLI rearranges objects. All 100 returned STL bounds matched their row/column
assembly placement. The installed binary does not report usable release metadata;
the tested `OrcaSlicer.dll` SHA-256 is
`4b05da998f09b0c40d672eaad89b3a3399de1d0b955430f1f91452563ddab2be`.
It returned success with a default-profile `calc_exclude_triangles` diagnostic.
This is model import/round-trip evidence, not slicing or physical-print evidence.

### Implementation decisions established by testing

- Generate and validate one native prototype, then clone its identical native shape
  and copy the authoritative mesh for every cell. This avoids repeated native
  construction and tessellation without changing geometry, part IDs or ownership.
- Explicitly dispose owned native wrappers. Native STEP writing still retains heap
  allocations, so terminate its worker after success or failure; retain the visible
  accepted design and rebuild CAD before another export. The approved memory ceiling
  remains 256 MiB. Generation-only reuse stayed at 100 MiB for 25 consecutive jobs.
- Keep camera and lighting preview-only. Preserve the WebGL drawing buffer for
  on-demand rendering; keep narrow camera controls in a keyboard-scrollable row.
- Pin dependencies and provide source/license provenance in `THIRD_PARTY_NOTICES.md`
  and `public/licenses/`. About links to the same-site notices and preserves the
  exact root license. The custom kernel's angular meshing argument is radians.

Known nonblocking output: the build warns about its 1.20 MB main JS chunk (329 kB
gzip) and the Emscripten conditional `node:module` branch. The separately served
WASM asset is 22.98 MB (7.32 MB gzip). Browser execution passes; upstream Fiber emits
a Three Clock deprecation warning. Missing-WebGL tests intentionally log a renderer
error. Physical print/fit and assistive technology checks are not claimed. The user
accepted the visual result before requesting the PR. Later mounting, packing,
presets and projects remain outside phase 01.

## Planning verification

On 2026-11-02, `npm run check` passed scaffold validation, both typechecks, the
production build, 21 Node tests and 38 Chromium browser tests (28.7 s for the browser
suite). `git diff --check` also passed. These results verify the existing foundation
only; they do not complete any new wall-art acceptance ID. No application code,
configuration or dependency installation accompanied planning.

### Research references

- [Replicad library/worker integration](https://replicad.xyz/docs/use-as-a-library/),
  published `replicad@1.2.0` and `replicad-opencascadejs@1.1.0` package metadata/types.
- [Vite worker bundling](https://vite.dev/guide/features.html#web-workers).
- [Fiber Canvas fallback](https://r3f.docs.pmnd.rs/api/canvas) and
  [on-demand rendering](https://r3f.docs.pmnd.rs/advanced/scaling-performance).
- [3MF Core 1.4](https://github.com/3MFConsortium/spec_core/blob/master/3MF%20Core%20Specification.md),
  [fflate 0.8.3](https://github.com/101arrowz/fflate/tree/v0.8.3).
- [Independent STEP reader](https://github.com/kovacsv/occt-import-js),
  [OCCT licensing](https://dev.opencascade.org/resources/licensing).
