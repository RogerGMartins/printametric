# Wall-art usage and debugging

## Wall-art usage and debugging

New sessions use generator 3. Surface and Shape controls precede Layout and identification in Workspace settings;
pitch, gap, seed and identification are in **Advanced layout and identification**.
The **Numbered plan** shows native contours and excluded fragments, with a keyboard
part-number lookup and enlarged selected contour. Exclusions require acknowledgment
before export. Whole-cell overflow reports actual assembly dimensions.

Generator-1/2 files retain original bytes and geometry until **Preview upgrade to generator 3** and
**Confirm upgrade** complete. Cancelled or failed candidates retain the accepted
design. Generator-2/3 exports use a leased temporary browser File: finish the download,
then select **Release downloaded file**. Quota/API failures are visible. Browser
storage is used only for explicit exports, not project persistence.

Break in `editor/design-client.ts` for accepted/candidate revisions, queued edits,
upgrade confirmation and exclusion acknowledgment. `geometry/layout-coordinator.ts`
owns budgets and the 120-second watchdog; `batch-client.ts` owns worker termination.
`editor/layout-export.ts` pins the selected revision and cleans failed export leases.
Inspect metadata and revision IDs, not complete user designs. Current regressions:

```sh
node --test tests/wall-art-runtime.test.mjs
node --test tests/wall-art-version-races.test.mjs
npm run test:browser -- --project=development tests/browser/wall-art-layouts.spec.ts
npm run check
```

The full gate rebuilds production output. A direct production browser run requires
a current build. The [capacity investigation](../investigations/native-capacity.md) includes historical v1-only and
test-fixture checkpoints; those descriptions do not override the integrated route.

The version-race tests use controlled legacy ports to reproduce a failed v2 load
after an unfinished v1 edit, STEP retirement with queued edits, and a newer edit
arriving before the deferred queue runs. Check retained definition/digest and original
byte identity together. They also check that committing the accepted values cancels
an older queued edit and clears a matching legacy CAD error. The runtime suite covers
the same accepted-value queue recovery for generator 2. The narrow layout browser
journeys also close the drawer and
activate model-error recovery in one task, before the native `toggle` event fires.

### Generator-1 compatibility

`npm ci` installs the pinned geometry dependencies. Vite serves the single-thread
CAD WASM as a same-origin asset; no CDN, credential or cross-origin isolation is
required. The asset is about 23 MB raw / 7.3 MB gzip; configure compression when a
hosting target is chosen. License/source material is in `public/licenses/` and
`THIRD_PARTY_NOTICES.md`. The explicit maintenance script
`node scripts/update-third-party-notices.mjs` refreshes those copies from pinned
packages/sources; it is not part of startup or the ordinary build.

Open Design, wait for Model ready, then open Workspace settings and scroll to Blade
pattern. Enter or blur commits a valid numeric draft. Revert restores accepted
parameters. Save design JSON and Load design JSON use versioned parameters; they do
not persist a browser project. Export STEP/STL/3MF captures one accepted revision.
Files use millimeters and assembly placement, not bed packing. STEP temporarily
rebuilds the CAD worker after download to release native export memory; the previous
preview stays visible. Seed is saved but has no geometric effect in generator 1.

Useful checks:

```sh
node --test tests/wall-art-core.test.mjs tests/wall-art-worker.test.mjs tests/wall-art-contracts.test.mjs
npm run check
node scripts/qualify-wall-art.mjs
npm run preview -- --host 127.0.0.1 --port 6473 --strictPort
node scripts/qualify-wall-art-browser.mjs
```

The last command is optional local evidence, after a build and with the preview
server running. It uses a headed Windows integrated-GPU Chromium profile, optional
Firefox, and the retained local `artifacts/t6/zoom-extension` for genuine page zoom.
It is not a portable CI prerequisite. Set `WALL_ART_URL` to use another preview URL.
Without the extension, reproduce 200% page zoom manually using the browser menu;
confirm CSS viewport and DPR changes as described above. Use headed captures when
checking an overlapping drawer: headless Chromium full-page screenshots can omit a
partially covered WebGL layer. Core browser regressions run in both CI projects.

For worker diagnosis, break in `geometry/worker.ts` at generation/export and in
`editor/worker-client.ts` at response acceptance, timeout and `retireSTEPWorker`.
Inspect epoch/revision, accepted digest and budget metadata; do not log complete
designs. The 30-second watchdog terminates blocked CAD and retains the last valid
client mesh. Retry restores native handles before export is enabled. Tests inject
controlled workers and a fake clock to reproduce stale completion, crash and timeout.
`tests/browser/wall-art-core.spec.ts` demonstrates WASM-request failure, explicit
Retry and missing-WebGL fallback without adding production debug controls.
Its camera regression checks the rendered silhouette after each zoom/rotate action,
two seed-only regenerations and a viewport resize, then checks a second activation.
It also loads a smaller, flat design and checks that it stays visible at the retained
camera scale. Far clipping includes the camera distance, target offset and model radius.
`WallArtPreview.tsx` consumes each relative command sequence once; model and viewport
synchronization must not apply it again.

Format breakpoints are in `src/shared/export/`. Node tests reimport curved native
STEP through Replicad and independent occt-import-js, and STL through Three's reader.
Browser tests use the independent 3MF reader and check all 100 world-space placements.
For offline slicer checking, run OrcaSlicer with `--arrange 0 --export-stl <model.3mf>`
from an artifacts directory; its default command otherwise rearranges the assembly.
Actual evidence and platform limits are in the
[core checkpoint](../qa/wall-art-core.md#implementation-checkpoint--2026-11-02).

For generator 4, run `node --test tests/wall-art-movement.test.mjs` and
`node --test --test-name-pattern="production movement" tests/wall-art-v3-runtime.test.mjs`.
After a production build on Windows, run `node scripts/qualify-shape-surface-app.mjs --movement`.
Compare the eight-point replacement, cancellation and peak working set with
[movement QA](../qa/wall-art-movement.md). Keep the application directory under artifacts/.
