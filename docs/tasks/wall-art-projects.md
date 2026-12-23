# Wall art 06 — Projects, recovery and sharing

[Plan revision 1](../plans/wall-art-projects.md) · [Specification](../specs/wall-art-projects.md). Approved 2026-12-23. Paths relative to `src/tools/wall-art/` except shell, tests and docs. IDs use WA-PROJECT.

| ID | Depends | Coverage | Owned paths and completion checks | Status |
|---|---|---|---|---|
| J1 | Approval | ST-1/3 AC-1/6 | model/, projects/, tests/ — exact migration table, strict envelopes, raw recovery, limits, invalid inputs and round trips | done |
| J2 | J1 | ST-1/4 AC-1/3/4/8/11 | projects/, tests/browser/ — transaction adapter, unique tokens, capacity, two-tab races, abort, quota and denial tests | done |
| J3 | J1 | ST-2 AC-5 | editor/, tests/ — unified accepted history, coalescing, reset baselines, eviction, failed Undo and redo branching | done |
| J4 | J2, J3 | ST-1/4 AC-1–5/8/10/11 | editor/, projects/, tests/browser/ — library, title, search, delete/restore, conflicts, recovery, autosave and Saved Undo across reloads | done |
| J5 | J4 | ST-3 AC-6/7/10 | projects/, editor/, tests/ — portable file, batch preflight, merge, corrupt member, cancellation and zero partial writes | done |
| J6 | J4 | ST-3 AC-9/10 | src/app/, editor/, tests/ — exact routes, Room history, fragment bounds, clipboard fallback and no network disclosure | done |
| J7 | J4 | ST-5 AC-10/12 | projects/, editor/, tests/ — empty, mixed and oversized gallery, rights checks, unsaved open and focus recovery | done |
| J8 | J5–J7 | ST-1–5 AC-1–12 | tests/, README.md, docs/ — failure matrix, both themes, keyboard, 320 px, real 200% zoom, AT review limits, full gate; update foundation, architecture, product, roadmap, guides and QA index | done |

[Verification and manual review limits](../qa/wall-art-projects.md).
