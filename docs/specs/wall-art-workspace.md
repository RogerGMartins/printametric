# Wall art workspace and starter

Status: **Implemented.** This replaces the bottom-drawer layout in the
[Gridline plan](../plans/gridline-application.md) and its dependent specs.
Keep the existing Gridline colors, themes, routes, and design controls.

## Editor layout

- **WS-5 — Quick design.** Start with visual style, size, relief height,
  colour and Randomize. Keep technical controls under Advanced. On the
  starter grid show a labelled live draft during edits, including before
  pointer release. Show precise geometry on acceptance. Save and export
  require the accepted revision. Invalid drafts retain the accepted view.

```text
Printametric        Design · existing workspace views           Theme · Help
Model settings    | Design · 3D / Numbered plan       | View tools (when open)
Projects          |                                    | Camera controls
Layout & shape    | Model and reference plane          | Display options
Files & export    | Orbit / Pan · Fit view             |
                  | Model status, errors and recovery  |
```

- **WS-1 — Menus.** Put model and print settings in a scrollable left column on
  desktop. Show the main groups immediately, and use disclosures for advanced
  controls. Keep project and export actions on the left. The right column contains
  only optional preview tools such as Wireframe, lighting, and exploded view. Open
  it on demand in 3D; reserve no space when it is closed or not applicable. Keep the
  main viewport as the largest area. At narrow widths, stack panels as disclosures
  around the preview with no horizontal overflow at 320 px or 200% zoom. Preserve
  native keyboard operation, visible focus, and focus recovery to invalid fields.
- **WS-2 — Starter.** New factory designs use a 250 × 250 mm rectangular square
  layout at 50 mm pitch: five rows and five columns, 25 ivory pyramid spikes.
  Use straight sides, 10% flat tips, no plinth, and 2.5 mm gaps. The stepped
  Dome uses 12 mm minimum relief and 43 mm amplitude. Keep the current generator
  and schema. Do not resize
  saved or imported designs, named presets, or older generator defaults.
- **WS-3 — Status.** Keep generation feedback with the preview, not in a side
  panel. During an update, keep showing the last accepted model and identify it as
  such. Use a short status, not a running timer. Keep Cancel, failure details,
  review and Retry available without opening a menu. Preserve existing export
  eligibility and export-job feedback. Measure startup before and after changing
  the starter; do not infer elapsed time from part count.
- **WS-4 — Navigation.** Put clearly labeled Orbit, Pan, and Fit view controls by
  the canvas. Support primary drag in Orbit or Pan mode, wheel zoom, and touch
  navigation. Keep keyboard buttons for orbit, pan, zoom, and fit. The 3D reference
  plane sits under the model and moves with it in the view. Preserve camera state
  on accepted edits and panel toggles; Fit view recenters the current model.
  The numbered plan and room preview keep their existing roles.

**Decision, 2026-12-25:** The user confirmed that movement is preview-only.
The camera moves around the model and its reference plane; saved coordinates,
part placement, and exports do not change.

## Quick editing extension (approved)

- **WS-6 — Both scopes (user choice).** Start on All blocks. Click or tap a
  piece, or choose its number by keyboard, to highlight it and reuse the same
  style thumbnails for that piece. Dragging the camera must not select.
  Show height, sharpness, colour and Reset block. Escape or Done returns to
  All blocks. Spacing affects neighbours and stays global.
- **WS-7 — Creative controls.** Summarize collapsed Shape, Frame & layout,
  Colours and Movement sections. Include palettes and distribution, movement
  presets with draggable centre, silhouette separately from physical border,
  density, spacing and selective randomization with undo. Every exposed quick
  control must update the live draft during input, including on touch.
- **WS-8 — Inheritance.** Only explicitly edited properties stay
  local. Preserve them through global edits, undo, save, reload and printable
  output. Warn before a layout change would remove edits; allow cancellation.
  Never transfer an edit by part number alone.

See the [technical plan](../plans/wall-art-workspace.md).
