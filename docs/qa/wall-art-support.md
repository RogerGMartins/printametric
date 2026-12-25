# WA-SUPPORT — local checks

2026-12-24, Windows, working tree from `dd4653e` including Phase 10.

- AC-1/3: `node --test tests/wall-art-support.test.mjs` passed browser locale
  selection, 17 paired help topics and numeric examples including mixed separators.
- AC-3/4/7: development Chromium passed the Italian keyboard journey at 320 px
  in forced colours, denied preference write and retry, review before copying
  and exact diagnostic text. The Projects journey restored a dismissed deletion.
- AC-3: Italian width `1,200` was rejected. Switching to English preserved the
  draft and changed the correction example to `12.5`. Switching to Italian
  during map preparation cancelled the document and retained the fitted plate
  and assembly with Italian accessible names. The same development journey
  completed actual plate downloads (`artifacts/s-fit.log`).
- AC-7: headed production Chromium at actual 200% zoom; opened Italian Help
  and Size with Enter. Page width 633 CSS px and open dialog width 601 CSS px,
  both equal to their scroll widths (`artifacts/support-zoom.mjs`).

- AC-3/7: the first run exposed two production tests against an older build
  and duplicate language reads in development. Bootstrap now reads language
  once before React mounts. After rebuilding, all five focused browser cases
  passed (`artifacts/support-retest.log`). `CI=true` on Windows with
  `npm.cmd run check:awake` passed 250 Node tests and 118 browser tests
  across production and development (`artifacts/support-final.log`).

- AC-3/7: after translating the camera, inspection tools, numbered plan,
  frame controls and upgrade notices, a 320 px forced-colours keyboard test
  selected part 2 in Italian and switched to English. The selected contour
  and wireframe setting survived. Both builds passed. Windows `CI=true`
  `npm.cmd run check:awake` passed 250 Node and 120 browser tests
  (`artifacts/support-preview-gate.log`).

- AC-3 follow-up (2026-12-25): decimal fields in palette, frame, assets and print preparation retain typed text. In both builds, the printer clearance test rejected ambiguous grouping and retained the draft on a language change. Node checks cover signed Italian limits and unknown error details. Windows `CI=true npm.cmd run check:awake` passed 251 Node and 122 browser tests (`artifacts/support-recheck.log`).

Open: dynamic text and detailed error coverage, including English diagnostic fallbacks. Human Italian and deployment policy review, physical touch
and screen reader checks have not been performed. No hosted service tested.
