# wall-art-layouts

[Plan](../plans/wall-art-layouts.md) · [Tasks](../tasks/wall-art-layouts.md)

T1–T6 integrated under revised capacity limits. No guaranteed 4,000-part throughput. Original gates below describe their recorded revision.

## Implementation checkpoint — native capacity blocker

The user subsequently approved this plan. Work started on local
`feat/wall-art-layouts`, based on phase 01's `135b06f`; PR #18 was still open.
No phase-02 changes have been published.

T1 now has strict v2 numeric/enumerated/inactive-field validation, exact 1/1 and 2/2
definition dispatch, bounded JSON parsing, an explicit no-cut upgrade candidate,
keyed random vectors and executable parameter cases. Existing editor/worker entry
points still accept only v1. Atomic upgrade UI, original-file download and v2 worker
integration are not implemented. The original digit/arrow polygons are authored;
fixture review and complete native containment/placement remain open.

The high-risk T3 memory experiment was pulled forward before completing T2 or
connecting the editor. `scripts/qualify-wall-art-layouts.mjs` builds synthetic
distinctly numbered and arrow-marked blades with native Boolean cuts, validates
solids and meshes, and attempts one assembled STEP. It does not pretend that its
64-column synthetic arrangement is reachable through the UI, or qualify all layouts.

- A 32-part smoke run completed native generation and STEP (3.59 MB output),
  with 100 MiB WASM capacity. This is feasibility evidence, not a supported tier.
- The final 512-part run stopped at **342 retained parts**, after about **15.95 s**:
  WASM capacity reached **623,509,504 bytes (594.625 MiB)**, exceeding the 512 MiB
  estimated geometry budget even before export and accepted/candidate overlap.
  Controller-plus-worker peak RSS was 635,834,368 bytes. RSS was sampled every
  10 ms from the controller; it is not presented as an isolated browser-worker heap.
- Earlier runs stopped at 345 parts. Explicit transform/compound cleanup and
  single-build, non-destructive, history-disabled Boolean operations did not resolve
  the growth. A diagnostic that released each finished native solid also stopped
  at 345. Repeatedly remeshing one v1 solid stayed at 100 MiB for 512 iterations.
  These narrow the investigation but do not establish the native root cause.
- Curved API probes succeeded for clipped/inset ellipses at 500×500, 80×2000 and
  2000×80. They do not replace the required 4×5 matrix, span or native export checks.

Evidence is in ignored `artifacts/wall-art-layouts/native-capacity-{32,512}.json`
and `release-diagnostic-512.json`. The script's failure exit is intentional when
a budget fails; it is an optional qualification command, not a passing CI claim.
The partial code passed `npm run check` under Node 24.15.0: scaffold validation,
both typechecks, production build, **34 Node tests and 56 Chromium tests**. These
verify the contracts and preserved phase-01 behavior, not phase-02 release capacity.
The current partial implementation cannot qualify 512 or 4000 parts. T2–T6 remain
incomplete. Do not increase budgets, reduce the requested tier, change the kernel,
discard accepted CAD or integrate the new controls without renewed plan review.

The user selected **Investigate 4000-part path**: retain the requested scope,
investigate memory and batching/export options, then present a revised technical
plan before changing the kernel or accepted-model retention. The following revision
is the result of that investigation and was subsequently approved as recorded below.

### Integrated editor checkpoint — 2026-11-03

After the user approved the contour/glyph sheet, T4/T5 connected generator 2 to
the editor. This checkpoint supersedes the v1-only implementation status above.
New designs use pair 2/2. Pair 1/1 keeps its original worker and saved bytes;
upgrade requires a generated preview and explicit confirmation.

The production coordinator validates before CAD, runs bounded fresh native heaps,
and accepts complete candidates atomically. It retains the previous design on
failure, cancellation and timeout. Export captures one accepted revision, restores
bounded native STEP batches, and streams output to leased temporary browser files.
Edits queue during export. Explicit release ends the successful download's lease;
failure and cancellation close workers before cleanup. No project persistence was
added. See the architecture document for module ownership and data flow.

| Acceptance | Integrated evidence |
| --- | --- |
| AC-1/2 | Native outline/extreme-aspect and deterministic cell tests; all twenty outline/layout families |
| AC-3 | Both boundary modes, radial clipping and actual bounds; browser whole-cell warning and inactive-policy explanations |
| AC-4 | Area/span boundaries, fragment metadata and all-removed failure; current-exclusion acknowledgment gates export |
| AC-5/6 | Stable numbering, native glyph/floor/clearance checks, explicit map-only IDs and enlarged native-contour lookup |
| AC-7 | Pure import/range/budget checks before CAD; real failed-candidate and cancelled-job retention, late-result rejection and watchdog tests |
| AC-8 | Twenty-family STEP/STL/3MF round trips; actual browser downloads; version-1 compatibility; pinned-revision/queued-edit tests |
| AC-9 | Both-theme 320 px keyboard/error recovery, all outline/layout selectors, numbered-plan lookup, and genuine 200% browser zoom |

Visual checks used the application at 1280 and 320 CSS px in both themes. The
numbered plan, enlarged lookup and controls remain reachable without page-wide
horizontal overflow. At genuine Chromium page zoom, `getZoom()` returned 2,
the viewport changed from 1280 to 640 CSS px, and DPR doubled from 1 to 2.
Evidence: `artifacts/wall-art-layouts/editor-review.json` and
`editor-<width>-<theme>-<view>.png`, plus the zoom captures produced by
`verify-editor.mjs`. The images were inspected. The design detector reported no
findings. Screen-reader, physical-touch and physical-print behavior remain unverified.

Integration checks exposed and corrected a startup race: an import could inherit
the cancelled startup job's WASM-fetch signal. Compiled-code loading now belongs
to the host, while each job can independently stop waiting. A browser regression
holds the WASM request and imports a design during startup. Earlier foundation
checks assumed only one `details`/`summary` in the page; they now target the workspace
drawer explicitly while preserving its focus, history and lifetime assertions.

Capacity remains the user-accepted measured limitation, not a promise that every
4000-part combination completes. The 120-second / 2 GB guards and 4000-part hard
ceiling apply to generation; each selected export has its own 120-second guard.
The measured 512-part fixture completed all stages. Large-tier p95 timing and
physical print readability are not qualified.

The final native export matrix now reports each outline/layout family as its own
bounded test. The earlier single 180-second test expired after nineteen families
while other native suites ran concurrently; no geometry assertion failed. Each
family keeps the same independent-reader checks and now has a 30-second timeout
with explicit worker termination on abort. This changes test organization, not the
application's generation/export watchdog or geometry tolerances.

Final local gate: `npm run check` under Node 24.15.0 passed scaffold validation,
both typechecks, the production build, **all 82 Node tests and all 70 Chromium
production/development browser tests**. Node tests took 178.1 seconds and browser
tests took 3.7 minutes. Actual editor STEP/STL/3MF downloads, file release, invalid
imports, explicit upgrades, cancellation, quota failure and collapsed error recovery
passed in both browser projects. Production asset inspection found no qualification
fixture entry points. `git diff --check` also passed.

An earlier run passed all native checks and 67 browser cases but failed three
workspace journeys: role locators excluded the tips checkbox inside the closed
drawer. Label-based state inspection now checks that hidden retained control;
the three targeted cases and subsequent full gate passed. No application timeout,
geometry tolerance or state assertion was relaxed.

Publication is stacked on the still-open phase-01 branch/PR #18. Local verification
does not establish remote CI success; the PR reports that status separately.

### PR #19 recovery fixes — 2026-11-03

Both review findings reproduced with controlled worker ports. A pending v1 edit
could finish while v2 generation hid legacy callbacks, leaving retained parameters
and native export CAD out of sync after v2 failure. Version switching now retires
nonmatching or busy legacy heaps. Revert rebuilds the retained v1 definition and
original bytes when necessary; preview refresh and export require matching CAD.

The second finding submitted a queued edit during STEP completion, before the
legacy client retired its heap. The outer queue now runs in a microtask after
retirement. A newer submission replaces the old queued edit. Deterministic tests
check the destination heap, accepted parameters/digest, byte identity and export.

The failed Ubuntu run `41613555177` exposed a separate delayed-toggle race in
collapsed error recovery. A same-task close/recover browser regression reproduces
the lost focus. Summary activation now updates controlled drawer state directly;
the existing keyboard path and same-task path both retain and focus the invalid Gap
value. The regressions failed before their fixes and passed in targeted local runs.

The follow-up `npm run check` under Node 24.15.0 passed scaffold validation, both
typechecks, the production build, **85 Node tests and all 70 browser tests**.
Node tests took 84.3 seconds; production/development browser tests took 2.6 minutes.
This includes the same-task drawer regression in both themes and both projects.
The recovered invalid field was also inspected in a 320 px dark-theme production
capture at `artifacts/pr19-recovery-dark-320.png`; focus and the original `99` draft
remain visible in the open drawer.

The next review identified two accepted-value recovery cases. Both reproduced:
committing the accepted parameters during export left an older edit queued, and
correcting a failed legacy edit cleared only the outer error. Accepted-value
recovery now discards the queued edit and clears the matching legacy CAD error.
Missing or mismatched legacy CAD is rebuilt instead of being declared exportable.
Original imported bytes and the captured export revision stay intact.

Controlled-port regressions cover both failures; the real generator-2 runtime test
also checks queued-edit cancellation when accepted values are restored. The final
local `npm run check` passed both typechecks, the build, **87 Node tests and all 70
browser tests** (65.2 seconds and 2.4 minutes). The previous follow-up commit passed
all four Ubuntu/Windows remote checks; the new commit requires fresh CI results.
