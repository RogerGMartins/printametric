# Wall art 04 — Movement

2026-12-23, Windows, working tree on 652f9cf. [Tasks](../tasks/wall-art-movement.md).

`npm.cmd run typecheck:app` passed. `node --test tests/wall-art-movement.test.mjs`
passed 10/10 in 9.34 s. M1 and partial M2 (WA-MOVE-AC-1–6/8): file and
field fixtures, flat/tilted and curved native translations, folded tilt rejection,
first exit across a notch, and width limiting. A finished flat part matched the
v3 canonical mesh with no points. With flow, its cap moved 5.7735 mm for 10 mm
of relief at 30°, matching reported travel within 0.001 mm.

## Integrated checks, same working tree base

`npm.cmd run check:awake` passed build, type checks, 202 Node and 94 browser tests
(`artifacts/movement-gate2.log`). The first run had two obsolete unknown-version
fixtures and one 120 s Spiral timeout. The fixtures now reject 5/5 and reject
old fields under 4/4. Spiral passed alone in 39.96 s and in the full rerun.

- AC-1–6/8: 11 movement tests include integrated curved geometry, neutral parity,
  native notch exit, folded surface rejection and candidate sweep. The production
  movement fixture in `tests/wall-art-v3-runtime.test.mjs` checks four adjusted
  parts through STEP, STL and 3MF readers. Uncertain ring saturation and folds
  can reject a candidate. These fixtures do not qualify every surface combination.
- AC-7/9: development and production Chromium covered keyboard edits and center,
  radius and fade drags, Escape and undo. Reviewed the desktop plan, narrow light
  settings and dark 200% workspace. At 320 px close the drawer for plan access.
  The zoom capture shows the workspace, not the complete point form.
- AC-10: `node scripts/qualify-shape-surface-app.mjs --movement` on Core Ultra 9
  185H, Windows 10.0.26300, Node 26.12.1, Chromium 156.0.8078.4. Build index SHA-256
  `055f2e4e61cefbf69e92fe03623513a746d252497c850584afce0e06391d28eb`.
  Local evidence: `artifacts/wall-art-shape-surface/application-2026-12-23T09-45-33.887Z/`.
  100-part cold 24.19 s, retained eight competing swirls 49.29 s, replacement
  29.75 s, alternating ±10 strength 44.52 s. Cancel acknowledged in 168 ms and
  accepted bytes matched. Peak 1,473,236,992 bytes across 82 working-set samples
  including controller RSS. Sampling can miss brief peaks and double-count shared
  pages. The 4,000-part ceiling is not a measured capacity.
- STEP/STL/3MF downloads took 13.82/1.92/4.30 s. Offline OrcaSlicer with
  `--arrange 0 --export-stl moved.3mf` produced 100 STL files (5,077,900 bytes).
  No physical touch, screen reader, hardware print, material support or remote CI
  qualification. No dedicated GPU leak measurement.
