# Phase 05 editor qualification

2026-12-23, Windows, working tree based on c42ddd7. [Tasks](../tasks/wall-art-editor.md).

- WA-EDIT-AC-2/4: `node scripts/check-wall-art-catalogue.mjs` exercised native parts, samples, volumes and clearance. 22 recipes passed; M8 failed near the centre. `node scripts/check-wall-art-catalogue.mjs M8` passed with lean 0.1 (100 parts, no narrow-phase candidates). M7 has 34 parts. See `artifacts/catalogue-clearance.log` for the original failure.
- AC-1/2/3/6/7/8: `palette, weight and inspection` exercises all counts and band buttons, gradient and hex editing, unavailable weight, worker identity, wireframe, room Escape and focus, unchanged saved bytes and viewport widths 320/390/768/1280/1920. Captures under `artifacts/palette/`. Worker identity alone cannot exclude messages to existing workers.
- `npm.cmd run check:awake` passed 206 Node and 96 browser checks (`artifacts/editor-gate4.log`). First run caught unsupported version and ID-less boundary fixture failures, corrected and retested. Two subsequent runs missed development deadlines (2 then 4). CrossDeviceService had restarted. Stopped the process before the passing run; causality not established. No timeout or budget changes.

## Production checks on Windows

See [reproduction](../guides/editor-testing.md). Measurements describe these inputs only.

- AC-1/4/9: all 23 recipes and six shortcuts matched their saved definitions. Cold start 10.504 s; retained jobs 8.89–17.19 s. Peak sampled memory 1,708,253,184 bytes over 230 samples (`artifacts/editor-profile.log`). No horizontal page overflow in either theme at 320/390/768/1280/1920 or the short-height case. Reviewed the screenshot sheet (`artifacts/editor-sheet.png`); M3 and M8 have similar bands but different top widths. Forced-colour capture is not a contrast audit.
- AC-9: local headed Chromium extension set tab zoom to 2.0 and read it back. Inner width changed from 1267 to 633 CSS px; document client and scroll widths both 626. Keyboard opened settings and Colours and selected eight bands (`artifacts/editor/zoom.png`).
- AC-3/4/7/10: second run cold 15.62 s, sampled peak 1,381,916,672 bytes, cancellation UI 39.84 ms (`artifacts/editor-pinned.log`). M1 undo restored colours and points. Room Back, Exit and Escape restored focus. Canvas recovered after simulated context loss. Band count and Lagoon edits sent zero worker messages.
- AC-3: changing palette immediately after export began preserved 100 Lagoon assignments in 3MF and 100 Sandstone entries in the STL companion. OrcaSlicer imported `artifacts/editor/pinned.3mf` and exported 100 STL files (5,322,800 bytes) with arrangement off. It reported `calc_exclude_triangles Unable to create exclude triangles`. This checks geometry import only.

- AC-6: `node scripts/check-editor-browser.mjs --inspection` compared SHA-256 before and after enabling wireframe and entering/exiting Room. Identical STL bytes, 3MF model XML and STEP DATA section. Peak sampled 1,342,771,200 bytes.

AC-3 follow-up (2026-12-25): independently read `artifacts/editor/pinned.3mf` with Python ZipFile and ElementTree. Resolved all 100 build items to distinct objects and part numbers. Each `pid` and `pindex` selected `1: Colour 1`, Lagoon `#163D48`. No triangle overrode the assignment. This verifies the exported file, not slicer retention.

Open: complete keyboard and contrast review, assistive technology, physical touch and owner visual review. No physical print. Project reload belongs to phase 06.
