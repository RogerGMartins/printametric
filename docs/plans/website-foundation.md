# Website foundation — implementation plan

Status: T1–T5 merged (T5 in PR #15); T6 verification is recorded below as history.
The later [Gridline — single application UI](gridline-application.md) plan was approved
on 2026-10-31 and owns the implemented replacement, fresh evidence, and study cleanup.
Earlier checkpoints and authorization limits below describe their original task
boundaries. They are not current application instructions. Historical screenshots
remain under `artifacts/`; runnable studies have been retired.
User approval recorded on 2026-10-30: start implementation, one task at a time,
with a review and separate pull-request opportunity after each task. Stop after
each task's checks; wait for the user's request before publishing or starting
the next task. The user explicitly requested T4 on 2026-10-30; implement support
dialogs in the current UI, then stop for review. PRs #13 and #14 are now merged.
The user subsequently requested implementation of the next task, authorizing T5
regression integration only. After the implementation handoff, the user requested
a PR for T5. After merging #15, the user requested updating main and implementing
the next task, authorizing T6 verification and documentation. Stop for review after
T6; that request did not authorize publishing or Gridline implementation. The later
explicit approval is recorded in the Gridline plan.
Scope/acceptance: [spec](../specs/website-foundation.md).
Module boundaries: [architecture](../engineering/application-shell.md#website-foundation).
Build owns integration and performs these tasks directly unless delegation is requested.

## Technical decisions

- One client-side React/TypeScript app, Vite, plain CSS, native controls/dialogs.
  Install compatible stable runtime/build packages and Playwright at implementation;
  retain one root lockfile and keep the OpenCode SDK outside the browser graph.
- Follow the [code practices](../engineering/application-shell.md#code-practices-for-the-foundation):
  one-way module dependencies, strict application types, pure state transitions,
  controlled settings, and cleaned-up browser effects. Bootstrap reads initial
  browser preferences once before rendering App; root StrictMode remains enabled.
- App owns session state. Pure TypeScript functions validate preference updates and
  resolve hashes; browser adapters own history, storage, and system-theme effects.
  React state is sufficient; no routing or global-state library is needed for three views.
- Separate `app/` shell coordination, `tools/wall-art/` tool content, and
  `shared/workspace/` common UI/types. App passes tool content to shared UI; shared
  code imports neither tools nor app. Add future tool algorithms inside their tool.
  Keep this a direct composition, with no tool registry or plugin framework.
- Preference updates accept `unknown` at their validation boundary. Return either
  an accepted typed value or a field error; an invalid update cannot replace valid state.
  Keep field errors separate from navigation and storage notices, with spec-defined
  clearing rules. No validation or browser side effects inside presentation components.
- Navigation resolves `{ view, replaceHash?, notice? }`; one controller handles
  link activation and history events, including idempotent active links. Initial
  resolution does not focus; later navigation closes a dialog and focuses the heading.
- Theme adapter returns preference plus read status. Explicit selection validates,
  applies in memory, then attempts storage; failure keeps the selected theme and
  previous stored bytes. Apply the effective scheme at the document root. Subscribe
  to OS changes only as needed and clean up listeners on unmount.
- Unit-test pure `.ts` modules with Node's existing runner (erasable TypeScript;
  typecheck separately). Use Playwright for actual browser behavior and production
  smoke tests. A test-only page exercises rejected updates/collapsed field errors;
  exclude it from production entry points and output.

See [ordered tasks and dependencies](../tasks/website-foundation.md).

## Integration checks

- Documentation tasks: T1 updates `README.md` with verified dev/build commands;
  T5 updates `docs/development.md` with application/browser checks, setup, and
  verified debugging steps: browser source breakpoints, targeted test execution,
  Playwright failure evidence, and storage-error reproduction using the fixture. T6
  reconciles `docs/architecture.md` with implemented boundaries and updates
  `docs/mvp-roadmap.md` from acceptance evidence. Check that each documented command
  works and that pending features remain marked pending before handoff.
- Configure Playwright to start/stop served production output for the main suite;
  use a separate dev-server fixture path for internal invalid-input recovery.
  Do not expose test controls through application routes or include them in `dist/`.
- Simulate storage exceptions before app initialization, system scheme changes,
  malformed hashes, history during dialogs, and keyboard-only operation. Verify
  actual focus and visible error recovery, not just component presence.
- In T2/T3, use typed actions and pure transitions to keep state/error changes
  together; keep browser writes outside those transitions. In T5, exercise the
  StrictMode development build for duplicate history/writes and listener cleanup.
  Review module imports and Hooks usage against the architecture before T6 closes.
- Each task documents module purpose and non-obvious behavior in comments. T6
  reviews readable names, direct control flow, useful error context, and current
  technical docs/diagrams; remove unnecessary abstraction rather than explaining it
  with more prose. No production debug UI or logging of full user designs.
- Inspect current CI before editing it. Install the browser used by the gate
  explicitly; keep model API keys and MCP services out of checks. Browser tests
  must leave existing scaffold/tooling tests running and fail the gate on regressions.
- After T6, report implemented ACs, changed files, commands/results, evidence paths,
  and limitations. No application work or acceptance is complete merely because
  this plan exists.

See [verification checkpoints](../qa/website-foundation.md).
