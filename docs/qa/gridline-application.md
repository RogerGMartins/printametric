# gridline-application

[Plan](../plans/gridline-application.md) · [Tasks](../tasks/gridline-application.md)

G1–G4 implemented and verified. Publication requires a separate request. Original gates below describe their recorded revision.

## Implementation checkpoint — 2026-10-31

G1–G4 complete: the real `/` uses Gridline; `settingsOpen` replaces the old session
field; theme actions retain the exact storage contract; the single settings drawer
owns both display fields and their recovery focus. Help/About preserve native modal
behavior and exact LICENSE text. No application dependency was added.

Changed implementation: `src/app/{App,ThemeControl}.tsx`, `content.ts`, `state.ts`,
`src/shared/workspace/{Workspace,WorkspaceDisplay}.tsx`, `types.ts`, and `src/styles.css`.
Updated Node assertions and production/development browser journeys; added
`tests/browser/theme-actions.mjs` and 16 Gridline/theme keyboard regression cases.
The baseline 22 browser cases remain. The existing error fixture needs no field
rename because it used default disclosure state; its journey now tests both recoveries.

Removed all eight tracked study files and all twelve inventoried ignored study
files. Removed the `.gitignore` trial allowlist. Preserved historical captures,
detector output, T6 evidence, installed Impeccable tools/licenses, and root LICENSE.
Updated the foundation spec, shared architecture, README, development instructions,
roadmap, and foundation plan. Product scope and geometry plans need no change.

### Acceptance evidence

Windows, Node 24.22.2, Chromium 156.0.8078.4, Firefox 157.0. Local evidence is in
ignored `artifacts/gridline-application/`; CI uses only tracked tests.

| IDs | Result | Evidence |
| --- | --- | --- |
| AC-1 | Pass | Dev `/` and rebuilt production `/` show the same cobalt header and one settings disclosure. Old study URLs fall back to this app; no iframe or old version remains. |
| AC-2/3 | Pass | Shared journeys retain direct routes, active-link idempotence, malformed-hash recovery, Back/Forward, and heading focus. |
| AC-4 | Implementation checked; user review pending | Both-theme closed/open captures at 320/390/768/959/960/1280/1920/2560 px and 640×400 reviewed. Document-coordinate assertions confirm unchanged canvas bounds and full width. Settings have no reserved empty columns. |
| AC-5/6 | Pass | Node state boundaries; browser checks retain open/closed settings across views, reset on reload, and independently recover tips/background errors by keyboard. Error regions remain above the drawer at desktop, 320 px, and short height. |
| AC-7/8 | Pass | Both OS schemes, Enter/Space, Use system focus, live OS changes, exact persisted values, denied/corrupt storage, retained bytes, and independent Retry. |
| AC-9/10 | Pass for tested keyboard/browser behavior | Chromium and Firefox navigation/dialog journeys; genuine Chromium 200% zoom; exact license scrolling, focus trap/restoration, and navigation dismissal. |
| AC-11 | Pass | Rendered minimum text contrast 5.77:1 Light / 5.57:1 Dark; minimum tested boundary/focus contrast 3.95:1 / 3.64:1. Error text 7.59:1 / 8.21:1. Both-theme forced colors and focus captures reviewed. |
| AC-12/13 | Pass | All view/tips/background combinations retain honest empty states and all summaries. Storage/download sentinels unchanged; included production graph has 27 modules and excludes tooling, tests, artifacts, CAD, and rendering packages. |
| AC-14 | Pass | Updated Help matches the real drawer/toggle; both-theme dialog journeys compare full text with repository LICENSE. |
| AC-15 | Pass | Final post-cleanup `npm run check` under Node 24.22.2 passed scaffold checks, both typechecks, build, 21 Node tests and 38 Chromium tests (2.6 min browser run). `git diff --check` also passed. |

Evidence files: `results.json`, `entry-results.json`, `contrast.json`, `modules.json`,
`matrix-{light,dark}-{closed,open}.png`, individual full-size Chromium/Firefox
captures, `forced-colors-*.png`, `errors-*.png`, `audit-*.png`, and `zoom-200-*.png`.
Genuine zoom used the isolated T6 extension: `getZoom` returned 2; viewport changed
1256×801 to 628×400; DPR changed 1 to 2. Keyboard/support journeys passed in both
themes. Short-height document scrolling is intentional; full-page resizing is not
used as zoom evidence.

The long-running preview on 4373 stalled Firefox asset delivery. The same build
loaded through a fresh strict-port preview on 4473 and passed Firefox journeys.
No application workaround was needed. The current handoff uses that fresh server.
Verified application URL: `http://127.0.0.1:4473/`. The development root at
`http://127.0.0.1:5173/` also shows Gridline. Final build: 27 modules,
8.16 kB CSS and 239.91 kB JavaScript (2.46 / 75.20 kB gzip).

Remaining gaps: user review of implemented visuals, screen-reader behavior, and
physical-touch testing. No commit, push, PR, deployment, or next task was performed.
