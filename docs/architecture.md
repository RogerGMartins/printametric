# architecture

Wall art owns [project state](specs/wall-art-projects.md). `projects/document.ts` validates portable data. `useWallArt` records accepted revisions. `projects/useProjects.ts` keeps the open write token separate from the library listing. `projects/store.ts` checks tokens and capacity in the same IndexedDB transaction as each write. The shell recognizes the two additional Design routes; only the tool interprets share content.

Schema 5 keeps palette metadata outside generator 4. `DesignClient` assigns material slots to accepted parts and shares the mesh buffers with preview and export. See the [editor plan](plans/wall-art-editor.md).

- [Stack, module boundaries and data flow](engineering/module-boundaries.md)
- [Application shell](engineering/application-shell.md)
- [Generator 2](engineering/layouts.md)
- [Generator 3](engineering/surfaces.md)
- [Generator 4](engineering/surfaces.md#generator-4-movement)
- [Generator 1](engineering/core.md)
- [Layout pipeline and worker budgets](engineering/layout-contract.md)
- [Printability and export verification](engineering/export-pipeline.md)
- [Hosting and references](engineering/hosting.md)

[QA](qa/README.md) · [Historical investigations](investigations/README.md) · [Documentation](README.md)
## Frame data flow

The [frame](specs/wall-art-frame.md) uses schema 6/generator 5. The worker reuses generator 4 decorative parts. `layout-coordinator.ts` schedules `frame-batch.ts` after clearance. It passes contours and native archives for the same candidate. The result retains assembly tiles and coupon archives separately. The tile map carries print transforms. Frame export selects the accepted tile set before invoking the shared layout exporter. The geometry digest includes frame and bed settings. Preview colour and visibility are local.
## Print preparation

`editor/PrintKit.tsx` owns session options and confirmation. `kit/packing-worker.ts` arranges full part envelopes by slot. `kit/assembly.ts` joins accepted IDs to plate placements and assembly contours. The views and PDF writer use those rows. `kit/plate.ts` replaces assembly placement for each export. Mesh positions rotate locally; the native STEP worker rotates the restored solid instead. `kit/prepare.ts` exports plates in sequence and transfers bytes to the archive worker. `kit/archive.ts` checks the reopened archive against the manifest and payload hashes. See [qualification](qa/wall-art-print-kit.md).
## Material and printer identity

`app/language.ts` resolves a browser or explicit preference. The shell passes
the locale to editors and the kit writer. The document cache depends on locale;
geometry and printer fit do not. `SupportDialog` receives a compact diagnostic
summary. It never needs a project file or storage dump.

Schema 8 retains generator 6. `integrations/materials.ts` checks saved bindings
against palette records. The CAD key excludes bindings. The print kit key includes
the complete project, layout revision, printer, options, frame choice, portable
format version and locale. `integrations/printers.ts` supplies the fixed bed
limits checked again by `kit/packing.ts` before placement.
`integrations/orca-worker.ts` writes the reviewed A1 project from accepted
meshes and plate placements. The review key adds the adapter version, explicit
mapping and exclusion acknowledgment. The output stays in the browser until saved.

## Local assets

`assets/normalize-worker.ts` reads local files. The SVG parser retains transformed curves and derives normalized rings. PNG scanlines and decoded JPEG pixels feed the same grid accumulator. Only normalized payloads enter schema 7/generator 6. `assets/settings.ts` validates references, derived data and crop on load. Trusted panel edits regenerate outline rings. The layout coordinator passes outlines to partition and frame jobs and image grids to part jobs. `geometry/image-moments.ts` integrates samples for height and palette assignment. See [asset checks](qa/wall-art-assets.md).
