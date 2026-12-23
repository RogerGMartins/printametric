# Gridline — single application UI

Status: **Implemented and verified; ready for user review.** User explicitly approved this plan
with “approve” on 2026-10-31. The user selected Gridline and requested:
“apply it. and remove the other ui versions, i want to continue with just one”.
G1–G4 are implemented as one vertical slice. The checkpoint below records the actual
application migration and cleanup; publication requires a separate request.

## Outcome and sources of truth

The application at `/` becomes the selected blue Gridline workspace: cobalt header
with navigation, edge-to-edge preview below it, one initially collapsed **Workspace
settings** panel along the bottom, and sun/moon theme action. No direction selector,
comparison iframe, legacy layout switch, or separate prototype remains runnable.

Historical visual references inspected and then retired: `artifacts/impeccable-trial/gridline-layout.mjs`,
`gridline-layout.css`, Gridline tokens/SVGs in `build-previews.mjs`, and the selected
study screenshots. Use their composition, not the multi-direction generator or
prototype event wiring. Behavior comes from the current application and
[foundation N1/P1/P2/H1 contracts](../specs/website-foundation.md), with the explicit
changes below. The older Quiet studio section is superseded, not an implementation
target. Existing [T6 evidence](../qa/website-foundation.md#t6-checkpoint--2026-10-31) covers
the previous UI and must not be presented as Gridline verification.

No new dependencies, geometry, export, saved-design format, or product scope.
Preserve the six pending T6 documentation changes and the installed Impeccable tools.

## Technical decisions

### Layout and visual system

- Replace the original stylesheet's layout/tokens rather than layering a second
  theme implementation over it. Keep one `src/styles.css` with Light/Dark tokens.
  Preserve Gridline cobalt `#153ac7` header in both themes; Light surface/stage/text
  start at `#ffffff` / `#f3f6fc` / `#14213b`, Dark at `#232d39` / `#1b242e` / `#f1f4f8`.
  Use the study's system typography, compact proportions, native controls and SVGs.
  Separate decorative dividers from ≥3:1 control boundaries and focus colors;
  verify normal text ≥4.5:1. Contrast corrections must retain the selected palette.
- App owns header, view links, active-view heading, theme actions, and shell notices.
  Shared Workspace owns the full-size preview and one native settings `details`.
  Preview fills the main area below the responsive header; opening the panel overlays
  the canvas without changing its bounds. No page max-width, side rail, or right gutter.
- Put tips, background radios, unavailable tool sections, and real-unavailability
  summaries in the panel's responsive auto-fit grid. No empty columns when view-specific
  groups disappear. Keep Dimensions/Parts/Plates available in every view, rather than
  copying the prototype's accidental coupling of summaries to Design-only content.
- Panel content has bounded vertical scrolling; its summary remains reachable.
  Size the panel against available workspace height, not only viewport height.
  Header wraps at narrow widths. For extreme height/zoom where header and minimum
  usable workspace cannot fit, permit document scrolling rather than clipping controls.
  No horizontal scrolling at 320 px or genuine 200% zoom. Native dialogs retain their
  own bounded scrolling and ≥12 px viewport margins.
- Keep view-specific empty messages and decorative-grid warning visible on the canvas.
  Move the foundation availability statement into the panel, accessible in all views;
  do not add fake preview geometry, dimensions, loading states, or unavailable actions.

### State, errors, and focus

- Rename the session-only `advancedOpen` field to `settingsOpen` in shared types,
  state/defaults/validators, fixture, and tests. Default false, retained across view
  changes, reset on reload. It has never been persisted, so no storage migration or
  compatibility alias is needed. Remove the nested Advanced disclosure entirely.
- Shared Workspace receives explicit shell-provided title/heading-ref and notice
  slots as needed; it imports no app/tool modules. Tool content stays in
  `src/tools/wall-art/content.ts`; shell status copy stays in `src/app/content.ts`.
  WorkspaceDisplay renders controlled tips/radios and their labels. Workspace owns
  the disclosure and recovery refs because it controls whether those fields are visible.
- Field errors and recovery actions remain **outside** the collapsible content in a
  visible, politely announced notice area. It stays reachable when the drawer is closed
  or the viewport is short; it must not cover the header or drawer summary.
  Review Preview background opens the panel and focuses the selected radio; add an
  equivalent tips recovery action if its invalid field is hidden. Opening alone never
  clears errors. Valid edits clear only that field; closing preserves values/errors.
  Keep theme/navigation notices and Retry independent of the drawer.
- Maintain ordinary hash links, modified-click behavior, active-link idempotence,
  Back/Forward, title updates, skip-to-main, and post-navigation heading focus.
  Use DOM order matching the header: brand, view links, theme actions, Help/About;
  the initial skip link precedes it. Main is followed by the panel summary and, when
  expanded, settings. Responsive wrapping must not use a conflicting visual order.
  Existing modal focus/inertness/restoration and navigation dismissal remain intact.

### Theme actions

- One native button with decorative sun/moon SVGs, accessible name **Switch to dark
  theme** or **Switch to light theme**, visible effective mode and System/Manual source.
  Activate by click/Enter/Space to select the opposite effective scheme explicitly.
- **Use system** appears only for an override; writes `system`, resumes OS following,
  and returns focus to the toggle. It is a separate action, not a third toggle state.
  Keep the exact `printametric.foundation.theme.v1` key and three string values.
- Route both actions through current validated `changePreference` and storage adapter.
  No writes during bootstrap/OS updates. A failed write retains the applied scheme,
  prior bytes, and Retry action; Retry resubmits the current preference without toggling.
  Theme errors describe the toggle. Keep System default, live OS changes, and Light
  fallback. Update Help to describe the actual controls and remembered preference.

See [ordered tasks and dependencies](../tasks/gridline-application.md).

## Verification requirements

- Reuse the 21 Node / 22 browser regression baseline; adapt selectors and behavior
  assertions, not just delete old checks. Add meaningful checks for toggle/System
  focus, failure/retry, drawer persistence and collapsed-field recovery.
- Geometry-of-layout checks: canvas meets both window edges and bottom of header;
  drawer open/closed leaves canvas bounds unchanged in normal layouts; no reserved
  settings columns across Design/Print layout/Assembly. Exactly one workspace
  disclosure (About's license disclosure remains separate).
- Review screenshots in both themes at 320, 390, 768, 959, 960, 1280, 1920 and 2560 px;
  short 640×400 and genuine Chromium 200% browser zoom. Test focus outlines, contrast,
  forced colors, errors with the drawer closed/open, and reachable scrolling.
- Chromium shared gate and Firefox navigation/dialog smoke. Preserve exact full
  LICENSE, storage/download sentinels, StrictMode cleanup and production dependency
  checks. Screen-reader/physical-device verification stays unverified unless performed.
- Application imports must not reference `artifacts/`. Dev and fresh production `/`
  must show the same Gridline composition. Check retired study paths cannot display
  old versions (SPA fallback to the single app is acceptable). No stale dist/dev-server
  link in the handoff. Evidence belongs under ignored `artifacts/gridline-application/`.

## Cleanup inventory and boundaries

Inventory taken on `fd144c6` with pending T6 docs; recheck before deleting. Migrate the
selected styling/SVGs and relevant layout assertions before removing their sources.

| Location | Action during G4 |
| --- | --- |
| Tracked `artifacts/impeccable-trial/`: `README.md`, `build-previews.mjs`, `content.js`, `gridline-layout.css`, `gridline-layout.mjs`, `index.html`, `preview.js`, `verify-gridline.cjs` | Delete all eight after migration. One actual app replaces all four directions and the standalone selected prototype. |
| Ignored files in the same directory: `contour.html`, `gallery.html`, `gridline.html`, `conventional.html`, `options.json`, `verify.cjs` | Remove obsolete runnable studies, direction payload, and study runner explicitly. Do not blanket-delete the directory. |
| Ignored `artifacts/foundation-redesign/`: `index.html`, `study.css`, `study.js`, `README.md`, `app-checks.js`, `review-checks.js` | Remove the superseded Quiet studio runnable study and its study-specific instructions/runners. |
| Existing PNG/WebP screenshots, detector JSON, `artifacts/t6/`, other task evidence/PR bodies | Retain historical verification evidence; remove active navigation/documentation links to old studies. Evidence is not a second maintained UI. |
| `.opencode/skills/impeccable/`, command, ignored engine/runtime; root LICENSE | Preserve tooling and licensing. No reinstall or broad runtime deletion. |
| `.gitignore` trial allowlist | Remove the eight-file exceptions; return all artifact outputs to ignored status. |

Preserve prior checkpoint results as history. Remove obsolete **active** prototype
run commands/links from README/development, and replace the stale visual spec rather
than keeping several current alternatives. Architecture owns the resulting shared
layout/focus contracts; docs must link to that source instead of duplicating it.

## Review decision

No unresolved product questions. Recorded approval covers the `settingsOpen` rename, one
drawer with visible collapsed-error recovery, persistent theme toggle, single-app
layout migration, and inventoried study cleanup. Commit/PR/deployment are separate
requests. Implementation now stops for user review of the working application.

Planning verification: Node 24.22.2 `npm run check` passed scaffold validation,
both typechecks, production build, 21 Node tests and 22 Chromium tests (46.3 s).
These verify the unchanged baseline, not the proposed Gridline implementation.

See [verification checkpoints](../qa/gridline-application.md).
