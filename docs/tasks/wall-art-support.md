# Phase 11 — Support tasks

[Plan](../plans/wall-art-support.md) · [Specification](../specs/wall-art-support.md). Approved 2026-12-24. AC prefix: WA-SUPPORT. Tool paths relative to `src/tools/wall-art/`.

| ID | Needs | AC | Owned paths | Completion check | Status |
| --- | --- | --- | --- | --- | --- |
| S1 | Approval | 1 | `content.ts`, `editor/`, `model/` | Map controls to help and verify defaults, effects, limits and reset scope | done |
| S2 | S1 | 1,7 | `editor/`, `src/app/` | Keyboard help for every section, text equivalents and hidden tips | done |
| S3 | S2 | 2,7 | `projects/`, `editor/` | Return, Edit, Remove and Dismiss preserve focus, undo and recovery | done |
| S4 | S3 | 3 | `src/app/`, `editor/`, `kit/` | Language parity, storage retry, decimal drafts and document invalidation without CAD | active |
| S5 | S4 | 4 | `src/app/SupportDialog.tsx`, `content.ts` | Exact license, privacy and contact state, review before copy, leak checks | done |
| S6 | S5 | 1–4,7 | `tests/wall-art-support.test.mjs`, `tests/browser/wall-art-support.spec.ts`, `playwright.config.ts`, `docs/`, README | Add tests with each step. Run both builds and full gate. Update guides, architecture, product, roadmap, QA and review gaps | active |

[Verification](../qa/wall-art-support.md). S4: further Italian work deferred by owner on 2026-12-25. S6: full Windows gate passed (251 Node, 122 browser). Release evidence still needs physical touch, screen reader and policy review.
