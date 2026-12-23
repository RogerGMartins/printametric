# Wall art 04 — Movement

[Plan](../plans/wall-art-movement.md) · [Spec](../specs/wall-art-movement.md)

Revision 1 approved 2026-12-23. Paths below use `src/tools/wall-art/` unless rooted
in tests, scripts or docs. AC and ST use the WA-MOVE prefix.

[Local verification and manual limits](../qa/wall-art-movement.md), 2026-12-23.

| ID | Depends | Coverage | Owned paths and completion checks | Status |
|---|---|---|---|---|
| M1 | Plan approval | ST-1, AC-1–4/8 | model/, tests/ — strict v4 validation, migration, seeded vectors, modifiers, resize and invalid cases | done |
| M2 | M1 | ST-2, AC-4–6 | geometry/ surface builders, tests/ — native moved fixtures, certified span, fixed bases, no folds, zero-effect parity | done |
| M3 | M2 | ST-2, AC-5/6/10 | geometry/ coordinator, clearance, batch protocol and exports, tests/support/ — bounded pair checks, stale/cancel, all three reimports and adjustment parity | done |
| M4 | M3 | ST-1/3, AC-1/7–9 | editor/, tests/browser/ — Plan controls, numeric and pointer parity, undo, error recovery, accessible narrow layout and upgrade journeys | done |
| M5 | M4 | ST-1–3, AC-1–10 | scripts/, tests/, docs/qa/ and index — production profile, eight fields, invalid limits, readers, visual review and full gate | done |
| M6 | M5 | AC-1–10 | README.md, docs/product.md, roadmap, specs, architecture, engineering and guides — align shipped versions, limits, troubleshooting and evidence; review final diff | done |
