# gridline-application

[Plan](../plans/gridline-application.md) · [Evidence](../qa/gridline-application.md)

G1–G4 implemented and verified. Publication requires a separate request. Original gates below describe their recorded revision.

## Ordered work — one implementation handoff

| Step | Depends on | Owned paths / work | Completion check |
| --- | --- | --- | --- |
| G1: Align contracts | Approval | Replace superseded visual sections of `docs/specs/website-foundation.md` with selected Gridline and decisions above; update `src/shared/workspace/types.ts`, `src/app/state.ts`, fixture and state/bootstrap tests for `settingsOpen`. | P1 validation/defaults retained; no stale field alias, persisted-key change, or contradictory active visual requirement. AC-5/6/8. |
| G2: Migrate actual app | G1 | `src/app/App.tsx`, optional focused `ThemeControl.tsx`, `content.ts`, `src/shared/workspace/Workspace.tsx`, `WorkspaceDisplay.tsx`, `src/styles.css`; adjust tool content only where needed for typed group placement. Keep SupportDialog behavior; adapt styling only. | `/` matches selected Gridline in both themes; single drawer, full-window preview, retained navigation/settings, visible errors, correct theme actions. AC-1–14. |
| G3: Update and verify regressions | G2 | `tests/browser/{workspace-journey,support-journey}.mjs`, `foundation.spec.ts`, `development.spec.ts`, test-only error fixture; reuse existing probes and T6 techniques. | Update assertions to real toggle/drawer behavior, preserving all prior failure/history/modal checks. Verify requirements below; `npm run check` passes. AC-1–15. |
| G4: Retire studies and document | G3 | Delete inventoried study sources below, remove `.gitignore` trial exceptions; update README, development, architecture, roadmap, foundation plan/spec and this plan with verified status. | Only `/` is documented as the UI; no study generator/selector or obsolete executable study remains. Historical evidence is labelled historical. Rebuild, rerun gate, inspect clean scoped diff and actual final application URL. |

No separate review gates between G1–G4. Implement and verify the entire slice before
handoff. Any new product/architecture decision beyond this plan requires renewed review.
