# Application shell

### Website foundation

These boundaries were approved for task-by-task implementation on 2026-10-30.
T1 supplies the entry point and separate browser/Node typechecks. T2 adds independent
state and browser adapters. T3 connects them to the responsive workspace, display
settings, and themes. T4 adds SupportDialog, Help/About content, and bundled license text.
T5 integrates the production/development browser gate. T6 checked module boundaries,
effect cleanup, and the included production graph: only app code, React/React DOM,
scheduler, license text, styles, and build helpers are shipped. Verification evidence
and remaining visual/assistive-technology gaps live in the
[T6 checkpoint](../qa/website-foundation.md#t6-checkpoint--2026-10-31).

```text
hash / history ── navigation adapter ──┐
storage / OS ──── theme adapter ───────┼── App state ── workspace / dialogs
user settings ─── pure validation ────┘
```

App coordinates accepted UI state and browser effects. Components render that state
and send user actions back; they do not read storage or interpret routes.

| Module | Responsibility |
| --- | --- |
| `src/main.tsx`, `src/app/App.tsx` | Bootstrap, session state, browser subscriptions, navigation/dialog focus coordination |
| `src/app/bootstrap.ts` | One-time route/storage/OS snapshot before React rendering; injectable browser for tests |
| `src/app/state.ts` | UI preference types/defaults and pure validation; no React or browser globals |
| `src/app/navigation.ts` | Pure hash resolution plus isolated history/event adapter |
| `src/app/theme.ts` | Validated theme persistence, effective scheme, and isolated storage/OS adapter |
| `src/app/ThemeControl.tsx` | Native sun/moon action, mode status, and Use system focus restoration; no storage access |
| `src/app/content.ts`, `SupportDialog.tsx` | View copy, Help/About, and same-site license access |
| `src/tools/wall-art/content.ts` | Wall-art availability copy and later-view empty states |
| `src/shared/workspace/Workspace.tsx`, `WorkspaceDisplay.tsx` | Common workspace layout, empty preview, summaries, and labelled display settings; receive tool content through props |
| `src/shared/workspace/types.ts` | Pure display preference and workspace content contracts; no app/tool imports |
| `src/styles.css` | Shared tokens, themes, responsive layout, and visible focus |

Use React state and native browser APIs for this slice. Test pure logic with Node
and integrated behavior with Playwright. Geometry/export lives in the independent
wall-art core layers described below. See the
[foundation plan](../plans/website-foundation.md) for tasks, dependencies, and checks.

Implemented integration contracts:
- `createFoundationState` returns fresh defaults. `transitionFoundation` validates
  unknown preference values and updates field errors without browser effects.
  Navigation and storage notices have separate lifetimes; successful field updates
  clear only that field's error. Display types stay in `shared/workspace/types.ts`.
- `createNavigationAdapter(window)` has no construction effects. Bootstrap calls
  `read(true)` once; subscribe to hash changes after mounting and apply `navigate`
  results directly after ordinary link activation. `pushState` emits no event;
  hash-changing Back/Forward emits `hashchange`, so no duplicate `popstate` listener
   is needed. Updates carry heading-focus/dialog-close intent; App handles heading
   focus after commit, consuming a ref flag even for active-view navigation. Initial
   entry never sets that flag. Dialog cleanup runs before App's heading-focus effect.
  Prevent the skip link's default hash change when connecting routing, and focus
  main directly: `#workspace` is not a view route.
- Bootstrap calls `readThemePreference(() => window.localStorage)` once outside
  rendering. An explicit selection first passes the state boundary and applies in
  memory, then calls `writeThemePreference`; its result updates the storage notice.
  Never persist from an Effect or revert the selected theme after a write failure.
- `readSystemScheme` falls back to Light. Mount `subscribeSystemScheme` for System
  with a bound `query => window.matchMedia(query)` and run its cleanup on preference
  change/unmount. It immediately reports the current OS scheme to cover changes
  since bootstrap. Derive the effective scheme and use `applyColorScheme` for the
   root `data-theme` and native-control `color-scheme` with shared CSS tokens.

Current Gridline presentation boundaries:
- App owns a pure reducer and OS snapshot, with cleaned-up navigation/media Effects.
  Layout Effects synchronize the root scheme, title, and requested heading focus.
  Bootstrap applies the initial scheme before mounting. No Effect writes storage.
- `tools/wall-art/content.ts` supplies empty-state and unavailable-section content.
  App selects it by view; shared Workspace knows no route or tool identity. Preview
  precedes settings in the DOM. App supplies title, heading ref, shell notices, and
  availability copy explicitly. Workspace owns the full-window preview and one
  bottom settings disclosure; its overlay does not resize the canvas. Panel content
  scrolls within half the workspace height. Short windows allow document scrolling.
- Workspace owns field refs and pending recovery focus. Its native disclosure reports
  actual toggles, ignoring matching programmatic open events. Session-only
  `settingsOpen` defaults false and survives navigation, not reload. WorkspaceDisplay
  renders controlled tips/background fields. Errors remain outside the disclosure;
  recovery opens it and focuses the checkbox or selected radio without clearing errors.
  Only a valid edit clears that field. Notice scrolling stays separate from settings.
- Theme notices include an explicit Retry theme storage action. It submits the
  current valid preference again without toggling. The sun/moon button selects the
  opposite effective scheme; Use system writes `system` and focuses the toggle.
  Both use the existing validation/storage path. Failed writes keep memory and old
  stored bytes; successful retries clear the notice. The persisted key is unchanged.
- The error fixture under `tests/fixtures/` mounts the real App with rejected
  updates. It is typechecked but has no production entry/import. Its test-only
  unmount export verifies effect cleanup. T5 runs the shared browser journeys
  through Playwright against separate owned production/development servers.
  Browser probes stay in `tests/browser/`; no test controls enter App.

T4 support-dialog boundaries:
- App owns `supportPanel` and stable Help/About opener refs. It mounts one
  `SupportDialog` for an accepted panel. Dialog actions do not change URL/history,
  display preferences, or storage. Reload starts with no dialog.
- SupportDialog opens with `showModal()` in a layout effect and focuses its heading.
  Native modal behavior makes the background inert. Tab wraps between the actual
  button/disclosure controls, including after a backdrop click focuses the dialog.
  Backdrop clicks do not dismiss it; Escape and Close request `supportPanel: none`.
- Cleanup closes the native dialog and restores its opener. On navigation, cleanup
  runs before App's layout effect focuses the new view heading. The same cleanup
  balances StrictMode's development setup cycle without stale close-event handlers.
- Help/About copy lives in `app/content.ts`. `LICENSE?raw` bundles the unchanged
  repository text into About's native disclosure. Wrapped, preformatted text shares
  the dialog's scroll container; there is no nested modal, fetch, or download.
- Dialog styles use the current Gridline tokens. Help documents the working toggle,
  Use system action, and bottom settings panel.

#### Code practices for the foundation

The [single-UI plan](../plans/gridline-application.md), approved on 2026-10-31, records
the Gridline migration, study cleanup, and fresh verification. The presentation
contracts above replace the earlier side-inspector layout without changing the
dependency direction. Historical T6 evidence describes the previous application.

- **Dependency direction:** `App` composes adapters and UI. UI receives typed props
  and callbacks; shared UI uses shared types, not app state types or browser adapters. Adapters
  may use pure validation, but never import UI. Pure modules have no browser globals
  or import-time side effects. Use relative imports and explicit module exports.
- **React:** use function components and Hooks. Keep shared accepted state in App;
  keep element refs and local focus behavior with their component. Derive labels
  and the effective theme from existing values rather than storing duplicate state.
  Use typed actions and pure transitions for related state/error updates. Keep App
  as the composition layer; extract focused hooks when subscription logic grows.
- **Effects:** rendering and state transitions stay pure. User actions trigger
  writes; Effects synchronize browser systems and clean up listeners. Dialog DOM
  operations belong to the dialog component. Enable root `StrictMode`; initialization
  and setup/cleanup must tolerate its development checks without duplicate history,
  storage writes, subscriptions, or focus changes. Read initial browser preferences
  through a bootstrap adapter outside rendering and pass the snapshot to App.
- **TypeScript:** enable `strict`, `noUncheckedIndexedAccess`, and
  `exactOptionalPropertyTypes` for application code. Use literal unions for allowed
  values and tagged success/error results. Validate `unknown` at external boundaries;
  do not replace checks with `any`, unchecked casts, or non-null assertions. Use
  type-only imports and erasable syntax for modules run directly by Node tests.
- **Vite:** use the official React plugin and separate browser and Node/tooling
  TypeScript configurations. Run application typechecking as well as `vite build`:
  Vite transpilation alone does not check types. Browser code must not import the
  OpenCode SDK, Node APIs, or test fixtures. Treat client environment values as public.
- **Components and CSS:** split by responsibility, not arbitrary line counts.
  Keep display settings controlled by accepted state. Use semantic HTML, native
  keyboard behavior, shared CSS tokens, and scoped class names. Extract shared
  controls when actual reuse appears; measure before adding memoization.
- **Verification:** Node tests cover pure transitions and adapter failure paths;
  Playwright covers user-visible behavior, real focus, and production output.
  Also exercise the development build with StrictMode enabled. Typechecking and
  tests enforce concrete contracts; review checks dependency direction and Hooks usage.
- **Readability and diagnosis:** follow the KISS rules in AGENTS.md. Document module
  purpose and explain non-obvious transitions, browser workarounds, and cleanup.
  Use descriptive function names and explicit error results so breakpoints and
  failure reports lead to the responsible operation. Keep technical explanations
  here and runnable debugging instructions in docs/development.md; add a focused
  tool document only when its contracts need more detail than the feature spec.

Guidance: [React state](https://react.dev/learn/choosing-the-state-structure),
[Effects](https://react.dev/learn/you-might-not-need-an-effect),
[StrictMode](https://react.dev/reference/react/StrictMode),
[TypeScript options](https://www.typescriptlang.org/tsconfig/), and
[Vite TypeScript](https://vite.dev/guide/features#typescript).
