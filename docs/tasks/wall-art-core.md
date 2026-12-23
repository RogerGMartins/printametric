# wall-art-core

[Plan](../plans/wall-art-core.md) · [Evidence](../qa/wall-art-core.md)

T1–T6 implemented and locally verified. Original gates below describe their recorded revision.

## Ordered tasks and completion checks

All tasks are executed by build after plan approval. Each task includes current
comments explaining units, ownership and non-obvious constraints. Stop for renewed
review if a task requires a material contract change.

| Task | Depends on | Files / work | Completion check |
| --- | --- | --- | --- |
| T1 — Freeze contracts and pure validation | Plan approval | Core/suite spec decision records; `model/` files; `shared/geometry/types.ts`; `tests/wall-art-core.test.mjs`, `tests/wall-art-contracts.test.mjs`, `tests/support/wall-art-cases.mjs` | AC-1/2/3/8: range/joint/version/depth/byte checks and analytical fixtures. Every active field/action/format/conditional branch maps to runnable N/B/I/E cases. Test reduced-cap rejection with a CAD-call sentinel and synthetic too-thin inputs. Mark later suite options unimplemented, not covered by core. |
| T2 — Canonical CAD and three-format round trips | T1 | Root manifests/lockfile; `shared/geometry/`, `shared/export/`; `geometry/generate.ts`; `tests/support/wall-art-kernel.mjs`; core tests; test-only reader fixture; Vite/typecheck configuration as needed; notices/licenses | AC-1–5/8: real Node/browser WASM initialization; named solids, native curved face, closed meshes, independent three-format reimports and 100 mm calibration. Freeze tolerances/API units and measured estimator inputs. Complete kernel provenance/license review before exit. This is the production headless path, not a throwaway prototype. |
| T3 — Worker and accepted-state lifecycle | T2 | `geometry/{worker,protocol}.ts`; `editor/{state,worker-client,useWallArt}.ts`; focused state/worker tests and test-only failure fixtures | AC-3/6/7/8/10: newest-only scheduling, atomic acceptance, serializer-call sentinels, captured export revision, hard cancel/timeout recovery, crash/retry, disposal and StrictMode cleanup. No stale commits or exports while restoration is pending. |
| T4 — Minimal editor and preview | T3 | Controls/preview components; App and Workspace slots/types; tool/app content; `src/styles.css`; existing foundation journeys and new `tests/browser/wall-art-core.spec.ts` | AC-1/6–10: real edit/save/load/download flow, invalid import/draft retention, focus/error recovery, no-WebGL export, stable full-width preview and retained design across navigation. Update obsolete Design-empty expectations while preserving shell/storage/dialog assertions. |
| T5 — Integrated gate and qualification | T4 | `playwright.config.ts`, `scripts/run-check.mjs`, test support and specs; `.github/workflows/ci.yml` only if required for new check steps/evidence | AC-1–10: shared gate discovers core tests in production and development; independent readers are exercised automatically. Windows/Linux reproducibility, Firefox correctness, 5 cold/20 warm measurements, genuine zoom, slicer import and screenshot review have recorded results. Required unverified checks remain blockers, not passes. |
| T6 — Document actual behavior and hand off | T5 | Shared docs and spec updates in the table below; checkpoint in this plan | Every AC has pass/fail/unverified evidence and artifact paths. Run final `npm run check`; inspect scoped diff and production assets. Report qualification/manual gaps and stop for user review. |

### Verification details that must not be missed

- `npm test` already discovers `tests/*.test.mjs`. Playwright currently selects only
  `foundation.spec.ts` and `development.spec.ts` in its project filters; explicitly
  include the new core spec in both projects. Browser test timeout must exceed the
  generation watchdog in timeout journeys without weakening normal waits globally.
- Existing foundation tests forbid every canvas/file input and accept only JS/CSS
  asset requests. Replace those Design-only assumptions with real model checks;
  allow expected same-origin WASM assets. Retain production fixture/Node/SDK exclusion,
  no external asset requests, theme-storage sentinels and exact root license checks.
- Run headless geometry without a GPU. Keep expensive CAD tests bounded and avoid
  initializing many kernels in parallel test processes. Store small original golden
  metadata in tests; generated models, screenshots and timings belong in ignored
  `artifacts/wall-art-core/`. Portable tests cannot require that artifact directory.
- Use Node tests for pure/state/CAD/round-trip assertions and Playwright for actual
  uploads/downloads, worker failures and focus. Test fixtures can inject controlled
  delays/failures; production must have no hidden debug query flags or test globals.
- Compare repeated numeric arrays at C2's 0.001 mm quantization and compare platform
  golden IDs/topology, bounds within 0.01 mm and volume within 0.1%. Repeat across
  seeds and non-step-aligned finite input values; do not demand identical STEP bytes.
- Pin/record the local CAD reader and target slicer versions during verification.
  Reader and slicer import must confirm assembly placement rather than auto-arrange
  or scale the model. Screen-reader/physical-touch checks need separate evidence;
  no hardware print is part of this plan.
