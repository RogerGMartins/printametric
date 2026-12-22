# Printability and export verification

## Responsiveness and printability

Bound file size, CAD operation/part count, triangle count, and parameter
combinations before generation. Run the WASM kernel off the UI thread, lazy-load
its assets, and measure initial download/initialization and peak memory. Use
transferable mesh arrays and request IDs to reject stale results. Keep only the
latest queued request; a synchronous kernel call may require terminating and
reinitializing the worker to enforce a timeout. A worker does not remove budgets.

Use CAD solid construction for the first blade pattern with explicit thickness
and clearance. Check kernel operation results and solid validity, then validate
the derived meshes independently. Three.js is the renderer, not the CAD kernel.
Do not build a custom general-purpose kernel or depend on runtime Blender.

Before the first slice is complete, add application typechecking/build and
determinism, validation, mesh, and export-round-trip tests to `npm run check`.
Add a browser smoke flow for keyboard parameter editing, invalid import recovery,
and actual STEP/STL/3MF downloads. CI should install the required browser explicitly.
Re-import STEP in a CAD reader to verify solids, dimensions, and curved surfaces;
check STL and 3MF dimensions, components, and transforms in a mesh reader/slicer.
Physical printing is separate from these checks.

## Export verification during implementation

Prior project experience establishes browser CAD/export feasibility; a separate
prototype is not required. During generator implementation, test a small curved
solid and a two-part example using the pinned Replicad/OpenCascade WASM build.
Check browser initialization, preview tessellation, and all three exports.
Round-trip and independently
inspect them: STEP must retain curved CAD faces rather than a shell of triangle
faces; STL/3MF must meet the stated approximation tolerance and preserve size.
Check multi-part placement and 3MF package validity in a target slicer. Record
download size, initialization time, memory, and any required hosting headers.
These are implementation acceptance checks, not completed evidence or optional formats.

OpenSCAD can run headlessly in a browser through its WASM port and produce STL
and other mesh formats, including 3MF where built in. Its documented native
export path does not support STEP. It is therefore not the chosen primary kernel
for this application's three-format requirement. Supporting user-provided SCAD
scripts would be a separate feature, not a prerequisite for parametric controls.

Review licenses of the pinned WASM distribution and its dependencies before
shipping. Replicad is MIT; OCCT uses LGPL 2.1 with an additional exception, so
notices/source and applicable redistribution requirements still matter. OpenSCAD
is GPL; integrating/distributing its browser engine needs separate compatibility
review with this project's restrictive license. Our LICENSE does not replace
third-party licenses. Server-side isolation is an alternative if browser
performance or integration licensing makes the chosen approach unsuitable.
