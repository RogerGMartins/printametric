# Wall art workspace and starter

Status: **Implemented.** This replaces the bottom-drawer layout in the
[Gridline plan](../plans/gridline-application.md) and its dependent specs.
Keep the existing Gridline colors, themes, routes, and design controls.

## Editor layout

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

See the [technical plan](../plans/wall-art-workspace.md).
