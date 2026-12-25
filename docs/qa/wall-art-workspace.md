# Wall art workspace and starter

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
