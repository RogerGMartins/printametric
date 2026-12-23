# Wall art 05 — Editor, colours and presets

[Plan](../plans/wall-art-editor.md) · [Spec](../specs/wall-art-editor.md). Revision 1 approved through E7, 2026-12-23.
Paths relative to `src/tools/wall-art/` except tests, scripts and documentation. IDs use WA-EDIT.

[Local verification and remaining checks](../qa/wall-art-editor.md). E4–E5 code is present; acceptance depends on E6. [Guide](../guides/editor-testing.md). Phase 06 must preserve the 5/4 palette and seeds across project reload and handle Room Back before leaving Design.

| ID | Depends | Coverage | Owned paths and completion checks | Status |
|---|---|---|---|---|
| E1 | Approval | ST-1 AC-2/3 | model/, tests/ — exact 5/4, migration, invalid inputs, all counts and slots, hash vectors, stable groups | done |
| E2 | E1 | ST-1 AC-4/5 | model/, geometry/, tests/ — qualify 23 recipes and six aliases, seeds, resize failure and reset baselines | done |
| E3 | E1 | ST-1/2 AC-2/3/6/8 | geometry/, editor/design-client.ts, tests/ — samples, volume, pinned materials, concurrent edit/export, reader checks and zero CAD on recolour | active |
| E4 | E2, E3 | ST-1/3 AC-1–5/9 | editor/, tests/browser/ — one drawer, all preset and palette actions, undo, invalid recovery and focus | active |
| E5 | E4 | ST-2/3 AC-6–10 | editor/, shell navigation, tests/browser/ — camera, light, components, wireframe, estimates, room Back/Exit and context recovery, unchanged export geometry | active |
| E6 | E5 | ST-1–3 AC-1–10 | tests/, scripts/, docs/qa/ — both themes, 320/390/768/1280/1920, short height, 200% zoom, forced colours, keyboard, visual review, resources, readers, slicer and check:awake | active |
| E7 | E6 | AC-1–10 | README.md, docs/ — update product, roadmap, architecture, spec status, guides and evidence index; record review limits and phase 06 handoff | active |
