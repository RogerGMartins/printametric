# Phase 10 — integration tasks

[Plan](../plans/wall-art-integrations.md) · [WA-INTEGRATE specification](../specs/wall-art-integrations.md)
Approved 2026-12-24. Source paths relative to `src/tools/wall-art/`.

| ID | Needs | AC | Owned paths | Completion check | Status |
| --- | --- | --- | --- | --- | --- |
| I1 | Approval | 1,3,5,6,7 | `docs/qa/wall-art-integrations.md`, QA index | Record source permissions, printer evidence matrix, target version, fixture and local handler feasibility; flag gaps by adapter | done |
| I2 | I1 | 1,2 | `model/`, `integrations/materials.ts`, `projects/` | Validate all 55 records, 8/6 migration and legacy replay, malformed and missing versions | done |
| I3 | I2 | 1,2 | `editor/` | Both selectors, 110 persisted choices, keyboard, Custom and offline fallback with zero CAD requests | done |
| I4 | I1 | 3,4 | `integrations/printers.ts`, `kit/packing.ts`, `editor/PrintKit.tsx` | Nine verified profiles, boundary and keepout fits, unknown variants, same-size switch and focus | done |
| I5 | I3,I4 | 4,8 | `kit/`, `editor/PrintKit.tsx` | Mutate each captured field; stale jobs, retries and ready files cannot target another revision | done |
| I6 | I5 | 5,8 | `integrations/`, `kit/` | Inspect actual target plates, IDs, scale, transforms and filaments; reject unsupported mappings and counts | done |
| I7 | I6 | 6,7,8 | `editor/`, `integrations/` | Consent, single invocation, no network, cancellation, unavailable/mobile, retry and download; verify real handler separately | blocked |
| I8 | I1–I7 | 1–8 | `tests/wall-art-integrations.test.mjs`, `tests/browser/wall-art-integrations.spec.ts`, `playwright.config.ts`, docs, README | Add tests with each task. Check both builds, keyboard, themes, 320 px, 200% zoom, full gate; update QA, product, architecture, guide, roadmap and support matrix | active |

[Actual project import](../qa/wall-art-integrations.md#actual-project-import)
passed on the pinned Windows target. I7 remains blocked for direct invocation:
the registered scheme has no verified local byte transfer. Use local download.
The [final local gate](../qa/wall-art-integrations.md#local-verification) passed
with the writer and I5 field mutation tests, cancellation and pinned retries.
I8 has local download evidence only for the desktop workflow.
