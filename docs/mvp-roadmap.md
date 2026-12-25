# MVP roadmap

Build the website foundation first, then the wall-art generator, editor, and
build-plate preparation workflow. Finish with a verified self-hosted release.

## Using this checklist

Work in milestone order. Create each spec when its milestone starts; the paths
below are planned files. Specs hold detailed scope, decisions, bounded contracts,
acceptance IDs, and checks. UI specs also cover layout, keyboard/mobile behaviour,
and error states. Mark items complete only after verification, recording evidence
and remaining gaps in the spec or implementation handoff.

## 1. Website definition

Planned spec: `docs/specs/website-definition.md`

- [x] Agree on the audience and primary journey: simple customization without CAD,
  opening directly into the tool with a default design and presets.
- [ ] Finalize workspace navigation and Help/About presentation; no separate
  homepage or catalogue is needed for the first tool.
- [ ] Define the visual direction and shared navigation, header, and footer.
- [ ] Define desktop/mobile wireframes and the overall editor layout.
- [ ] Record agreed MVP boundaries and acceptance criteria.
- [ ] Resolve the revised definition's proposed mounting-frame and document-kit
  scope, including whether board/template mounting is included.

Done when the website structure and experience are agreed and ready to build.

## 2. Website foundation

Planned spec: `docs/specs/website-foundation.md`

- [x] Set up the application with the selected stack and existing root lockfile.
  Verified in the [T1 checkpoint](qa/website-foundation.md#t1-checkpoint--2026-10-30).
- [x] Implement responsive styling, shared layout, navigation, and routing.
  T3 browser checks cover both themes, history/focus, and 320–1280 px widths. See the
  [T3 checkpoint](qa/website-foundation.md#t3-checkpoint--2026-10-30).
- [x] Build the tool-first workspace shell, light/dark themes, and supporting content.
  Help/About and full-license access are implemented; see the
  [T4 checkpoint](qa/website-foundation.md#t4-checkpoint--2026-10-30).
  The approved [Gridline migration](plans/gridline-application.md) replaces the old
  presentation with one application and retires the standalone studies.
- [x] Build the wall-art page layout for subsequent editor integration.
- [ ] Verify keyboard navigation and mobile layouts, review screenshots, and
  include application build checks in `npm run check`.
  T5 integrates the build, Node tests, and Chromium production/development journeys
  into the shared gate and CI configuration. Current Gridline evidence is recorded
  in its migration plan; T6 remains historical. This combined item stays open for
  user review of the implemented visuals and screen-reader/physical-touch verification.

Done when users can understand the product and navigate to the first tool.

## 3. Wall-art generator and exports

Planned spec: `docs/specs/wall-art.md`

The [core slice](specs/wall-art-core.md) now implements the fixed blade pattern,
strict versioned JSON, shared preview/export tessellation and three assembled
formats. Its [implementation checkpoint](plans/wall-art-core.md) tracks qualification.
The wider checklist stays open for mounting, additional patterns and full acceptance.

Phase 02 adds the approved four outlines, five layouts, underside identification,
numbered contour lookup and disk-backed exports. Its
[checkpoint](plans/wall-art-layouts.md) records the accepted timing limitation:
512 parts is a completed measured case; 4000 is a hard ceiling, not guaranteed
throughput. Generator 1 remains reproducible and upgrade requires confirmation.

Phase 03's [reviewed shape/surface scope](specs/wall-art-shape-surface.md) has its
accepted native-CAD checkpoint and completed production integration. Fresh generator-3
designs use stepped Wave; seven fields, shape controls, independent seeds and
direct confirmed upgrades from v1/v2 are connected. The
[implementation plan](qa/wall-art-shape-surface.md#integrated-production-qualification--2026-11-10) records the passing shared gate,
100-part production/export qualification and remaining measured limits. This does not complete mounting, print preparation
or hosting, and does not convert the 4,000-part ceiling into a throughput promise.

Phase 04 adds [movement](specs/wall-art-movement.md) to new generator-4 designs.
The [local checks](qa/wall-art-movement.md) cover the 100-part starter, eight
competing points, editor interaction and all three export formats.

- [ ] Define the first panel/pattern, backing and mounting, parameter ranges,
  clearances, tolerances, and generation budgets.
- [ ] Implement validated deterministic CAD generation with explicit seeds.
- [ ] Derive validated preview/export meshes from the same canonical CAD solids.
- [ ] Implement versioned saved-design serialization and validation.
- [ ] Implement STEP, binary STL, and standard 3MF export.
- [ ] Check invalid/boundary inputs, reproducibility, collisions, geometry
  validity, export round trips, and millimeter scale.

Done when supported designs produce reproducible valid geometry and exports.
No separate CAD/export feasibility prototype is required given prior project
experience; correctness checks remain part of this implementation.

## 4. Interactive editor

[Phase 05 editor](specs/wall-art-editor.md) is in [qualification](qa/wall-art-editor.md).
[Phase 06 projects](specs/wall-art-projects.md) adds local recovery and portable designs. See [qualification](qa/wall-art-projects.md).

[Phase 07 frame](specs/wall-art-frame.md) adds a backing, tile map and coupon for [digital evaluation](qa/wall-art-frame.md). [Phase 08](qa/wall-art-print-kit.md) prepares decorative plates and assembly documents. Physical frame qualification remains separate.
[Phase 09](qa/wall-art-assets.md) adds local SVG outlines and PNG/JPEG fields through an explicit design upgrade.

[Phase 10](qa/wall-art-integrations.md) adds PLA selections, printer limits and local A1 OrcaSlicer project downloads. Direct desktop transfer remains blocked.

[Phase 11](qa/wall-art-support.md) adds local help, language selection and reviewed diagnostics. Italian coverage and release review remain open.

Core provides numeric controls, camera inspection, worker recovery and explicit
local save/load/export. This is partial editor delivery; catalogue, automatic
storage, exploded/component views and print preparation remain later work.

- [ ] Connect accessible parameter controls and interactive 3D preview.
- [ ] Implement worker-backed generation, stale-result handling, and visible
  loading, pending, validation, and failure states.
- [ ] Add local JSON save/load; failed imports preserve the previous valid design.
- [ ] Add automatic local saving/restoration with visible storage failures and recovery.
- [ ] Add progressive disclosure and assembled/exploded/component preview controls.
- [ ] Connect Design, Print layout, and Assembly views with consistent part IDs,
  form summaries, and undo/reset recovery.
- [ ] Add explicit format selection and export from the accepted design captured
  at click time; parameter edits must not serialize export files.
- [ ] Verify keyboard/mobile editing, preview, save/load, and actual downloads.

Done when the first generator is usable end to end through the website.

## 5. Build-plate configuration and print preparation

Planned spec: `docs/specs/print-preparation.md`

- [ ] Define plate width/depth, build-height limits, margins, and fit rules.
- [ ] Implement plate configuration, plate preview, and oversized-part feedback.
  Keep size and margins available from the start of editing, with current plate
  counts in the workspace. Support a shared margin and per-edge overrides.
- [ ] Define and implement supported multi-piece layouts, stable numbering,
  colour grouping, and assembly guidance, with multiple plates where needed.
- [ ] Specify and implement the approved mounting sections and assembly documents;
  candidates include full-scale/tiled maps, a print checklist, and kit manifest.
  Keep all selected outputs tied to one design revision.
- [ ] Distinguish assembly positions from print positions; verify exported
  placement, dimensions, and plate fit.
- [ ] Decide whether oversized panels are rejected or split; splitting requires
  specified joints and assembly rules, separate from arranging existing pieces.
- [ ] Inspect representative exports in a slicer and arrange a physical print
  trial before treating mounting and physical tolerances as proven.

Done when users can prepare supported designs for their printer and understand
their fit and assembly.

## 6. Verification and self-hosted launch

[Launch requirements](specs/mvp-launch.md) · [Release plan](plans/mvp-launch.md)

- [ ] Verify the website-to-download workflow and all required acceptance IDs.
- [ ] Check representative browser/mobile performance and resource budgets.
- [ ] Complete geometry/export checks and slicer inspection; record limitations.
- [ ] Choose hosting target/domain and implement repeatable static deployment.
- [ ] Finish usage instructions, third-party notices, and launch license review.
- [ ] Run `npm run check`, record release evidence, and deploy when authorized.

Done when a new user can reach the hosted site and prepare/download a design
without developer assistance.

## After MVP

More patterns/outlines, a second generator, slicer-specific projects, and
monetization follow demonstrated demand. Accounts, cloud saves, billing, a
database, and a generalized plugin framework are outside this MVP.
