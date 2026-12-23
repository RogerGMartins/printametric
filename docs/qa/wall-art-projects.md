# Phase 06 verification

Windows, 2026-12-23, working tree based on 70fa776. [Tasks](../tasks/wall-art-projects.md).

- `node --test tests/wall-art-projects.test.mjs`: document validation, bounded history, tokens, backup, share and gallery fixtures.
- `npx.cmd playwright test --project=development wall-art-projects`: 5 passed in 42.6 s (`artifacts/projects-focused3.log`). Real reload, shared-origin tabs, quota, abort, denial with file download, Saved Undo, synthetic pagehide, search, copy, delete/restore, backup cancellation and invalid member, keyboard, 320 px, gallery, clipboard fallback and Room Back.
- Synthetic lifecycle events do not prove storage completion after termination. No human screen-reader review or community content approval. The shipped catalogue is empty.
- Headed Chromium at actual 200% zoom, both themes: keyboard open and save, inner width 1267 → 633 CSS px, dialog scroll/client width 601/601. Reviewed `artifacts/projects-{dark,light}.png` before changing dialog mount timing.
- Full verification caught an inactive dialog, stale density estimate and pending movement Undo. Fixed all three. The StrictMode check now includes the exact project preference and recovery reads and the share subscription. Final `npm.cmd run check:awake` passed build, type checks, 211 Node and 106 browser tests (`artifacts/projects-delivery.log`).
