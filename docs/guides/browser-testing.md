# Browser regression runner

### Browser regression runner

`playwright.config.ts` owns two Chromium projects and their server processes:

- `production`: serves the existing `dist/` on `127.0.0.1:4273`; runs navigation,
  settings, both-theme desktop/320 px dialogs and exact license, storage failures,
  live system theme, honest empty states, and the JavaScript-disabled notice.
- `development`: serves Vite on `127.0.0.1:5273`; runs the shared journeys plus
  collapsed-error recovery and StrictMode subscription/history/storage checks.
  The error fixture exports test-only unmount access to check listener cleanup.

Both servers use strict ports and are stopped by Playwright. Occupied test ports
fail startup instead of silently reusing a stale server. Normal dev/preview ports
5173/4173 remain separate. Each test receives a fresh browser context. The runner
uses two workers, no retries, failure screenshots/traces, and an HTML report.
CI uploads `playwright-report/` and `test-results/` on failure for seven days;
these paths are ignored locally. A failed journey fails the shared gate.

```sh
npm test
npm run build
npm run test:browser
npm run test:browser -- --project=production --grep "failed write"
npm run test:browser -- --project=development --grep "collapsed rejected input"
```

`npm test` explicitly selects `tests/*.test.mjs`, so Node does not discover
Playwright specs. It and the shared gate run one Node test file at a time. Native
CAD fixtures already create bounded worker heaps; CPU-count-based file concurrency
multiplies those heaps and competes with fixture deadlines. Worker isolation and
individual timeouts remain unchanged. `npm run test:browser` expects an up-to-date
`dist/`; the full
`npm run check` always rebuilds it. To step through a browser test, append `--debug`
to a targeted command. Inspect the failed assertion and retained DOM snapshot in
`test-results/`; open `npx playwright show-report` or use
`npx playwright show-trace <path-to-trace.zip>` for actions, DOM, and network evidence.
Use `DEBUG=pw:webserver` in your shell environment to diagnose server startup.

The CI suite checks the Gridline application, native theme actions, stable canvas
bounds, drawer lifetime, and collapsed tips/background recovery in Chromium.
Historical T6 separately ran the shared workspace/support helpers in Firefox 157.0, both themes,
and checked desktop/320 px layouts. Install that optional engine with
`npx playwright install firefox`; use `firefox.launch()` from `@playwright/test`,
a fresh context, and the exported journey helpers against a served build. T6's
disposable local runner and evidence are in ignored `artifacts/t6/`.

For manual zoom reproduction, serve the production build, set browser page zoom
to 200%, and confirm the CSS viewport halves and devicePixelRatio doubles relative
to 100% on the same display. Check workspace keyboard controls and Help/About in
both themes, including scrolling the full license and restoring opener focus.
Do not substitute CSS zoom, pinch zoom, or changing the emulated viewport. At page
zoom, use a viewport capture rather than full-page screenshot resizing.

See the [T6 checkpoint](../qa/website-foundation.md#t6-checkpoint--2026-10-31) for
measured contrast, bundle inspection, screenshot paths, and per-acceptance results.
Screen-reader and physical-touch behavior remain unverified. Current Gridline
verification and user-review status are in the [migration checkpoint](../qa/gridline-application.md).
