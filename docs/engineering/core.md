# Generator 1

### Generator-1 core implementation

The approved implementation follows these boundaries. The
[phase-01 plan](../plans/wall-art-core.md) records the user's accepted starter/settings,
task dependencies, qualification evidence and remaining gates.

- Keep tool parameters, JSON validation, generation, worker protocol and editor
  state under `src/tools/wall-art/`. Keep independent canonical mesh types, CAD
  initialization/validation and format writers under `src/shared/`. Shared writers
  consume validated parts and transforms, never wall-art parameters or a Three scene.
- App owns the mounted tool session alongside foundation state and composes explicit
  preview/control/summary/notice slots into Workspace. Workspace retains the existing
  disclosure and a small open/focus recovery contract. It imports no tool. Design
  gets geometry controls; navigation retains the session while later views retain
  their unavailable workflows. Foundation preferences do not become project storage.
- One module worker owns CAD handles and accepted mesh arrays. Versioned parameters
  and bounded serializable messages cross the boundary; UI receives copied mesh
  buffers and metadata. Worker epochs and request IDs prevent stale acceptance.
  A provisional candidate becomes accepted atomically after all checks succeed.
- Queue only the newest generation request. Serialize CAD generation and explicit
  exports, capturing the accepted export revision/format at click time. Retain at
  most accepted plus candidate/export-pinned result; account for retained and copied
  buffers. Selected export adapters load on demand where practical. No parameter,
  camera or navigation action serializes model files.
- A blocked synchronous kernel call requires worker termination for hard cancellation
  or timeout. Termination also destroys accepted CAD handles. Keep the last valid
  mesh/parameters on the client; restore CAD from that definition in a fresh worker
  and disable exports until restoration validates. Do not present lost handles as
  export-ready. Errors retain visible prior geometry and explicit Retry/Revert actions.
- The native STEP writer retains memory inside its kernel despite wrapper cleanup.
  Retire the worker after each STEP export, then rebuild accepted CAD (or the latest
  queued edit). A failed STEP operation also destroys that worker and offers Retry.
  This bounds native lifetime without changing the 256 MiB budget. Repeated browser
  downloads and isolated native workers verify this path; generation-only reuse
  stayed at 100 MiB WASM capacity in the 25-job check.
- Preview uses on-demand rendering and the canonical mesh arrays. Camera, lighting,
  and drawing-buffer preservation are renderer-only. The bottom drawer overlays the
  canvas without changing its dimensions; narrow camera actions scroll horizontally.
- Dependencies are pinned in the root manifest and lockfile. Use the single-thread WASM build
  as a same-origin Vite asset, with ES-format workers for dynamic export imports.
  Verify package/source licenses, matching APIs, startup cost and measured memory
  during the first headless implementation task before qualifying the slice.
- Verify independent STEP import plus reimported analytic CAD faces, and independent
  STL/3MF parsing from actual bytes. The shared gate must discover Node tests and
  wall-art browser tests in both production/development projects. Manual slicer,
  visual, accessibility and performance evidence remains separate from CI timing.

Native loft, fuse and STEP writer handles are explicitly deleted, including on
failure. They must not depend on JavaScript finalizers to release WASM memory.
The default 100-part mesh has 2,000 triangles. The initial WASM capacity is 100 MiB;
capacity plus retained/copied mesh and serialization estimates is bounded at 256 MiB.
This estimate is not the browser's total process memory. The separate WASM download
is about 23 MB uncompressed (7.3 MB gzip); host compression affects cold startup.
