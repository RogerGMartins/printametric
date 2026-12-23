# Application checks and debugging

### Application checks and debugging

- `npm run dev` starts Vite with source maps and React StrictMode checks.
  Generated `artifacts/` and `playwright-report/` files are excluded from its file
  watcher to avoid scanning large evidence trees. They remain locally servable;
  manually refresh artifact pages after regenerating them. Application source
  and test fixtures retain normal hot reload.
- `npm run typecheck:app` checks browser code using `tsconfig.app.json`.
  `npm run typecheck` checks Node-only tools, Vite/Playwright configuration, and
  TypeScript browser tests using `tsconfig.json`. JavaScript journey helpers are
  imported with `allowJs`; they remain runtime-tested rather than JS-typechecked.
- `npm run build` checks app types and creates static output in `dist/`.
  `npm run preview` serves that output locally; rebuild after source changes.
- `npm run check` runs scaffold validation, both typechecks, the production build,
  Node tests, and Playwright production/development browser regressions. CI uses
  this same gate on Linux and Windows. First run `npm ci` and
  `npm run test:browser:install` to install Chromium and required OS libraries.
  Repeat browser installation after a Playwright upgrade. No MCP service or model
  credentials are needed for these tests.
  CI allows 20 minutes for the complete job, including cold browser installation;
  individual test deadlines and application generation limits remain separate.
- On Windows laptops, `npm run check:awake` runs the same gate while holding a
  temporary system/display keep-awake request. It restores the thread's previous
  execution state on exit; it does not change the power plan or deadlines. Use it
  for unattended local verification: Modern Standby can suspend native work and
  cause unrelated Node/browser timeouts. Explicit Sleep or lid closure still wins.
  The wrapper uses built-in Windows PowerShell and
  [SetThreadExecutionState](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-setthreadexecutionstate).
  If native jobs slow down in a background terminal, run the same gate in a
  separate Windows console. From PowerShell at the repository root:

  ```powershell
  New-Item -ItemType Directory -Force artifacts | Out-Null
  $p = Start-Process cmd.exe -ArgumentList '/c npm.cmd run check:awake > artifacts\check-console.log 2>&1' -PassThru
  $p.WaitForExit()
  if ($p.ExitCode) { throw "Check failed ($($p.ExitCode)). See artifacts/check-console.log" }
  ```
  To diagnose a suspected suspension, inspect System events from
  `Microsoft-Windows-Kernel-Power` (Modern Standby entry 506 / exit 507) and compare
  their timestamps with the failed run. CI continues to use `npm run check`.
- To debug startup, open the dev URL and the browser's Sources panel, find
  `src/main.tsx` or `src/app/App.tsx`, set a breakpoint, and reload. Check the
  browser console and Vite terminal for failures. StrictMode can render twice
  in development. Production output does not contain source maps or debug fixtures.

On a fresh page, tab order is Skip to workspace, view links, theme toggle,
Use system (when overridden), Help, About, and Workspace settings.
Activating Skip moves focus to main without changing the hash; the next Tab then
reaches the settings summary. View activation and Back/Forward focus the view heading.
Enter opens settings; its content scrolls independently. Native arrow keys change radios.
Enter/Space on the sun/moon button selects the opposite effective theme. Use system
restores OS following and returns focus to the toggle.
Settings survive view changes; reload resets them except the stored theme.
Disable JavaScript to check the startup notice.

For T2 logic checks with the supported Node version, run
`node --test tests/foundation-state.test.mjs`. To isolate storage failures, run
`node --test --test-name-pattern="theme storage" tests/foundation-state.test.mjs`.
The tests import erasable TypeScript directly; this does not typecheck it, so keep
running the shared gate. Storage doubles reproduce denied property/method access,
corrupt values, failed writes, and retries without changing browser data. Inspect
the failing assertion and its stack location to compare accepted state, returned
notice, and retained bytes. Navigation/media doubles also expose history writes
and subscription counts. No debug controls are added to the application.

T3 bootstrap checks: `node --test tests/foundation-bootstrap.test.mjs`. For UI error
recovery, run `npm run dev` and open `/tests/fixtures/workspace-errors.html` at its
local URL. This fixture starts with Grid retained after an invalid update, settings
closed, and independent tips/theme errors. Keyboard-activate Review Preview background:
Grid receives focus and its error remains. Choose Plain to clear only that error.
The fixture is app-typechecked but excluded from the production entry and `dist/`.

Set Sources breakpoints in `App.tsx` (`changePreference`, `applyNavigation`) and
`state.ts` (`transitionFoundation`) to inspect accepted values and separate notices.
For a storage write failure in an isolated dev tab, enter this in DevTools, select
a different Theme, then restore the method and activate Retry theme storage:

```js
const originalSetItem = Storage.prototype.setItem;
Storage.prototype.setItem = () => { throw new Error('Test storage failure'); };
// After checking the visible warning and retained in-memory theme:
Storage.prototype.setItem = originalSetItem;
```

Reload also removes this temporary override. Use a separate browser profile for
these checks so existing preferences remain untouched. T3 browser assertions are
reusable functions in `tests/browser/workspace-journey.mjs`, accepting a Playwright
page and base URL. The Playwright production and development projects now run
these through `npm run check`. Manual screenshots/evidence belong in ignored `artifacts/`.

T4 browser assertions are in `tests/browser/support-journey.mjs`:
`verifySupportDialogs(page, baseURL, expectedLicense, theme)` accepts the repository
LICENSE text and an optional `light`/`dark` theme. Run against dev and served build
with a fresh browser context; the Playwright runner does this as part of `npm run check`.
The journey checks exact license text, modal focus, backdrop handling, keyboard
scrolling, Close/Escape restoration, and Back/Forward/malformed-route dismissal.

To diagnose dialog focus, open Help or About using Enter. In DevTools,
`document.querySelector('dialog')?.matches(':modal')` must be true; inspect
`document.activeElement` after Tab/Shift+Tab, Escape, and browser Back/Forward.
Use a breakpoint in `SupportDialog.tsx` at setup/cleanup or `keepTabInside` to
follow native DOM changes. After Close, the opener has focus and no dialog remains;
after navigation, the new view heading has focus. In About, keyboard-open Read full
license, use Ctrl+End to reach the bottom on Windows/Linux, then Tab to reach Close.
The license disclosure resets on reopening. Test at 320 px and in both themes.
T6 verified genuine Chromium 200% page zoom in both themes: an isolated test
extension used `chrome.tabs.setZoom`, `getZoom` returned 2, CSS viewport halved from
1256×801 to 628×400, and devicePixelRatio doubled from 1 to 2. Workspace and modal
keyboard journeys passed. Earlier 640×400 reflow evidence alone was not a zoom test.
