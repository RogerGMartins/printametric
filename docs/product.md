# Product direction

See [Wall art workspace](specs/wall-art-workspace.md) for the current editor layout and starter.

## Goal

Local help and reviewed diagnostics are available without an account.
[Language selection](guides/support.md) is independent of saved designs.

Printametric will offer a series of browser-based parametric tools that produce
printable 3D models. First: modular wall art with an interactive preview and a
downloadable print kit. The owner will self-host the official service and may
monetize it through ads or paid features. Local personal use remains possible.
The source is public under a restrictive personal-use license, not open source.

The [portable print kit](guides/print-kit.md) prepares decorative parts locally. Makers confirm printer limits and review the result in a slicer.
Makers can save approximate PLA colours and select a named printer for placement. They confirm filament assignments for supported A1 project downloads or assign them in the slicer.
Makers can [import local assets](guides/local-assets.md) for outlines, relief and palette matching. The complete project retains the normalized source for offline edits.

## MVP delivery order

Follow the [MVP roadmap and checklist](mvp-roadmap.md): define and build the
website foundation, then the wall-art generator, editor, build-plate preparation,
and self-hosted launch. Create feature specs as each milestone starts.

## First generator

1. One rectangular panel and one deterministic blade pattern.
2. Controls for panel dimensions, spacing, height, thickness, top width ratio, and
   seed. The [core spec](specs/wall-art-core.md) fixes the approved starter, ranges
   and tolerances. Version 1 uses equal-height upright blades and an inert seed.
   Generator 4 adds an optional lean limit.
3. Interactive 3D preview with clear units and parameter validation.
4. Export STEP, binary STL, and standard 3MF from the same canonical CAD model.
   Keep CAD solids for STEP and use their controlled tessellation for preview
   and mesh exports. Verify all three formats during generator implementation.
5. Save/load a versioned JSON design locally and reproduce its geometry.

Preview updates follow valid parameter changes. STEP/STL/3MF compilation and file
packaging occur only when the user explicitly presses Export/Download, and only
for the selected format. No background file exports on edits. The downloaded
file must represent the accepted design captured when the export was requested.

Acceptance must include deterministic output, bounded generation, no neighbour
collisions at supported settings, finite vertices, closed positive-volume
components, millimeter scale, and round-trip validation for each format. STEP
must preserve CAD solids, not merely wrap a tessellated STL; it need not preserve
the generator's feature history. Validate STEP in a CAD reader and STL/3MF in a
slicer. Standard 3MF model export is required; slicer-specific project settings
and filament/plate presets are a separate future scope. A visual preview is not
evidence that geometry or an exported file is valid.

## Shape and surface

Phase 03's [shape and surface scope](specs/wall-art-shape-surface.md) implements
seven field families, uniform two-axis taper, straight/curved
sides, stepped/continuous/planar tops, optional per-part plinths and independent
layout/surface seeds. Fresh designs use the approved stepped Wave with curvature 2.2;
old files retain their original generator and require an
explicit minimal-change upgrade. The [technical plan](plans/wall-art-shape-surface.md)
records the accepted native-CAD checkpoint and integrated qualification status.
Generator 4 adds [movement](specs/wall-art-movement.md) to the same starter.
New designs use schema 5 with generator 4 for [colours and presets](specs/wall-art-editor.md).
[Projects](guides/projects.md) are local to the browser. Download a project file to keep a separate copy.
The optional [frame](guides/frame.md) supports CAD evaluation. Mounting strength and wall installation remain unqualified.
Up to eight points direct the tips while the bases stay fixed. See the
[measured limits](qa/wall-art-movement.md). Failed candidates retain the prior design.

## Print preparation and launch (within MVP)

- Multi-piece kits, stable numbering, assembly map, colour grouping, and packing
  against configurable build-plate dimensions.
- Self-hosted deployment and usage documentation.

## After MVP

- Phase 02's expanded outlines/layouts and physical identification are now approved
   next-phase work. The user accepted the [measured capacity limitation](investigations/layout-timing.md#measured-capacity-continuation--approved)
   and approved continuing under a 120-second watchdog and 2 GB memory cap.
   They now run in the editor with explicit generator-1 compatibility and upgrade.
   Further patterns and slicer-specific
  3MF project integration remain later work.
- A second tool and shared editor controls when needed. The initial website
  opens directly into the first tool; add a catalogue when it becomes useful.
- Monetization with privacy and layout considered.

## Decisions still needed

The application stack and geometry boundaries are selected in
[architecture.md](architecture.md). Core ranges and modeled minima are approved;
physical print trials are separate. Remaining decisions: mounting mechanism;
hosting target/domain; monetization format. Accounts,
billing, ad networks, databases, and a plugin framework are not initial-slice
requirements. Validate the custom license with legal counsel before commercial
launch, especially contribution rights and generated-output restrictions.
