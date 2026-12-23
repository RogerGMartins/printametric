# website-foundation

[Plan](../plans/website-foundation.md) · [Evidence](../qa/website-foundation.md)

T1–T5 merged; T6 verification historical. Gridline supersedes this UI. Original gates below describe their recorded revision.

## Ordered tasks

Each task includes its relevant checks. T6 completes cross-cutting verification.

| Task | Depends on | Work and files | Done when |
| --- | --- | --- | --- |
| T1 — Runnable shell | — | Add `index.html`, `src/main.tsx`, `src/app/App.tsx`, `vite.config.ts`, and `tsconfig.app.json`; update root package/lockfile. Use the official React plugin, root StrictMode, and strict browser types separate from Node/tooling types. Add dev/build/preview/app-typecheck scripts while retaining tooling typechecks. | Dev and served static build open the shell; app typecheck passes; browser entry graph excludes development tooling. AC-1 groundwork. |
| T2 — State and adapters | T1 | Add `src/app/state.ts`, `navigation.ts`, `theme.ts`, `src/shared/workspace/types.ts`, and `tests/foundation-state.test.mjs`. Implement P1 validation, N1 hash resolution, and injectable P2 storage/system adapters. | Tests cover allowed/invalid values, missing/corrupt/denied storage, retained state/bytes, and recovery. AC-2/3/6/7/8 logic. |
| T3 — Workspace and navigation | T2 | Connect App to adapters through one-time bootstrap; add shared Workspace/WorkspaceDisplay, tool/app content, and CSS. Build header, links, notices, empty views, summaries, settings, and responsive themes. Add bootstrap regressions, reusable browser journeys, and the error fixture needed to verify recovery. | Navigation/history/focus, retained session settings, reload defaults, and responsive order work in browser journeys. Shared modules have no app/tool imports. AC-2–9/11/12. |
| T4 — Support dialogs | T3 | Add `src/app/SupportDialog.tsx`; connect Help/About, exact content, and unchanged LICENSE as bundled text. Implement dialog focus, close restoration, and navigation while open. Add reusable `tests/browser/support-journey.mjs` for T5's runner. | Keyboard-only Help/About and full-license access work at narrow widths and zoom. AC-9/10/14. |
| T5 — Regression integration | T3, T4 | Add `playwright.config.ts` and `tests/browser/foundation.spec.ts`; reuse the T3 journey helpers/error fixture. Add scripts to run unit tests explicitly without Node discovering Playwright files; extend `scripts/run-check.mjs` and the existing CI workflow with app checks and browser installation. | Shared gate retains existing checks and runs the build, unit regressions, and production browser suite. Dev-only fixture also exercises collapsed-error recovery. AC-1–3/5–10/12–15. |
| T6 — Visual and compatibility check | T5 | Review screenshots/contrast and focus at spec sizes, 959/960 px, and 200% zoom in both themes. Smoke-test a second browser engine. Inspect production network/dependencies and download/storage sentinels. Put evidence in `artifacts/`. | `npm run check` passes; AC-1–15 have pass/fail/unverified evidence, environment details, and remaining gaps in the handoff. |
