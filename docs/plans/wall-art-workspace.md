# Wall art workspace and starter — implementation plan

Status: **Approved 2026-12-25** by request to continue and finish the redesign and default model. Scope: [WS-1–WS-4](../specs/wall-art-workspace.md).
Work order and checks: [tasks](../tasks/wall-art-workspace.md).

## Technical approach

### WS-6–8 extension — approved by user

Reuse QuickDesign with one explicit target. Local thumbnails apply a block
profile at its own position; the global surface remains intact. Use stable
cell identity for sparse property overrides. Validate a new saved version,
require confirmed migration for old files, and resolve properties before
both live sampling and precise construction. Check clearance, material
assignments and export agreement before enabling output. Extend live layout,
movement and border support before exposing each matching shortcut.
See [tasks](../tasks/wall-art-workspace.md).

### Approved workspace

WS-5 approved by the request to implement simplification and instant tuning.
Reuse validated drafts and the surface field for a bounded display mesh.
Keep the draft outside accepted history and all output paths.

1. **Measure and shrink the startup job.** Compare old and new factory definitions
   on the same browser and machine. Record cold page load to accepted preview and
   CAD job elapsed time separately. Use a single factory definition for fresh
   workspace, New design and retry without an accepted project. Check call sites
   in `useWallArt.ts` and `design-client.ts`, including project restoration and
   the New design confirmation. Leave `DEFAULT_PARAMETERS_V4` and earlier model
   defaults alone so catalogue entries and fixtures do not change implicitly.
   Keep the current worker, validation, work limits and exact CAD pipeline.
2. **Replace the drawer with columns.** `Workspace` owns responsive layout,
   notices and settings focus recovery. `App` composes view-specific controls;
   the wall-art preview owns its view options and camera state. If the right
   column needs a slot, make it optional and tool-independent. Move existing
   controls, not their state. Keep engine/validation errors outside disclosures;
   expand the correct group before moving focus. Preserve EN/IT labels, both
   themes, hash navigation, and the Design/print-layout/assembly workflows.
3. **Improve the current 3D controls.** Use the existing camera controls and add
   a render-only reference plane in model coordinates. Update viewport framing
   for resized columns without replaying commands or resetting user navigation.
   Keep manual fit and keyboard parity. Camera gestures, plane rendering and view
   options must not submit worker jobs or affect saved parameters or exports.
   Keep the canvas mounted when switching to the numbered plan.

No new dependency, geometry algorithm, storage schema, or export path. If the
smaller starter still feels slow, report the measured bottleneck before proposing
changes to the CAD pipeline. Larger designs remain subject to existing limits.

During implementation, link the new contract from the active foundation and
wall-art specs that still describe the drawer. Mark older decisions as superseded
only for the affected layout/default. Update engineering notes and usage guides
to match verified behavior; keep QA evidence separate.
