# Wall art workspace and starter — tasks

[Spec](../specs/wall-art-workspace.md) · [Plan](../plans/wall-art-workspace.md)

| ID | Depends on | Acceptance | Owned paths | Completion check | Status |
| --- | --- | --- | --- | --- | --- |
| WSW-1 | Approval | WS-2, WS-3 | Factory parameters, editor and tests | Compare startup and verify 25 accepted parts and saved dimensions. | done |
| WSW-2 | WSW-1 | WS-1, WS-3, WS-4 | Shared workspace, App, styles, editor | Check responsive columns, status and keyboard access. | done |
| WSW-3 | WSW-2 | WS-1, WS-4 | Preview, styles and browser tests | Verify pan, fit and camera retention across edits and panel changes. | done |
| WSW-5 | WSW-3 | WS-5 | Editor, app, styles, browser tests | Verify drag before release, saved parameters and colour. | done |
| WSW-6 | Extension approval | WS-6, WS-8 | Wall-art model, geometry, projects, exports | Round-trip one edited cell, invalid IDs, migration and layout cancellation; check neighbouring geometry and material groups. | active |
| WSW-7 | WSW-6 | WS-6, WS-8 | Editor and browser tests | Test selection versus orbit, keyboard, touch, live edits, inheritance and reset. | active |
| WSW-8 | WSW-7 | WS-7 | Wall-art editor, model, geometry, tests and docs | Verify live feedback for each creative control, undo and precise output. | active |
| WSW-4 | WSW-3 | WS-1–WS-4 | Browser journeys, docs and QA | [Evidence and remaining checks](../qa/wall-art-workspace.md): full suite, retry, print, export and touch. | active |
