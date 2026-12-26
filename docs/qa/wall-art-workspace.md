# Wall art workspace and starter

## WS-5, curved sides, working tree on eb9901c

Production Chromium generated and saved Blocks at 43 mm relief, 26% sharpness
and 1.5 curvature (`Blocks accepts` in `tests/browser/wall-art-core.spec.ts`).
All eight `wall-art-surface-domains.test.mjs` tests passed, including side
profile checks at all 31 quick curvature steps for 26% and 90% sharpness
on a 47.5 mm square. These numerical checks use the 0.0002 mm tolerance;
only the reported combination was exercised through the browser here.

Full Windows check after the fix (`artifacts/flank-check-full.log`): 241 of
252 passed in 38 minutes, including the curvature regression. Four failures
and seven cancellations hit 30 s or 120 s native geometry or export limits.
The earlier run also had timeouts, but the affected tests differ.

## WS-6–8, working tree on eb9901c

Production Chromium tests in `tests/browser/wall-art-core.spec.ts` passed for
live slider feedback, canvas selection, Escape, individual edits, global colour
inheritance, save and reload, reset, selective movement randomization, undo
and keyboard vortex positioning. The build passed after adding the schema 9
frame and asset guard. Schema 9 stores generator 4 overrides; physical frame
and asset projects use other generators. A second WS-6/8 run passed with a
cancelled resize after reload. Remaining checks: touch hardware, individual
material groups and export re-import.

Windows `npm.cmd run check`: 243 passed, 3 failed, 5 cancelled. All eight
exceptions were timeouts. Four passed on serial rerun. Ring, dome and compact
Spiral also timed out on an archive of eb9901c. Production spiral export
passed there in 118.54 s but exceeded 120 s in the working tree, including
in isolation. Timing regression unresolved. Local logs: `artifacts/check-blocks.log`,
`artifacts/check-blocks-rerun.log`, `artifacts/baseline-blocks.log`.

WS-5 · Windows · eb9901c + quick design working tree. Production Chromium
at 1366 × 800 with software WebGL: 1.05 s to visible draft canvas in one
local run. This measures neither CAD readiness nor interaction latency.
Playwright `WS-5|fresh generator` passed: canvas pixels changed during
drag, save was disabled until ready, and final JSON contained the chosen
wave, depth and colour. Checked desktop light and 320 px dark screenshots.

2026-12-25 · Windows · c95b90d and working tree · [WS-1 through WS-4](../specs/wall-art-workspace.md)

Wave starter comparison (before the pyramid change): one fresh headless Chromium run per production build, SwiftShader, 1366 × 800.
Navigation start to visible canvas: 45.83 s for 100 parts, 12.51 s for 25.
This includes page startup and does not measure worker time or first painted pixels.

Build passed. Production Playwright passed the four light/dark 320/1280 layout
cases, all four keyboard camera cases across edits and resize, pan/fit, starter
save, navigation/history and desktop keyboard help. Inspected desktop light and
narrow dark screenshots. The design detector reported no findings.

`npm.cmd run check` exceeded 160 s during native tests. Full export, retry,
print and physical touch journeys remain unverified.
