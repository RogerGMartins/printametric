# Lifecycle and delegation

## Lifecycle

| Stage | Entry point / owner | Required output |
| --- | --- | --- |
| Specify | `/spec wall-art` -> specifier | `docs/specs/wall-art.md`: bounded parameter and mesh contracts, acceptance IDs, exclusions, test plan |
| Design UI | `/design docs/specs/wall-art.md` -> frontend | UI section in that same spec: layout, controls, keyboard/mobile behavior, states |
| Plan implementation | `/plan-implementation docs/specs/wall-art.md` -> build | [Plan](../plans/README.md) and [task list](../tasks/README.md); stop for user review |
| Approve plan | User reviews the plan and requests changes or implementation | Explicit approval of the current plan before coding |
| Implement | `/implement docs/specs/wall-art.md` -> build | Execute the approved plan as a verified vertical slice |
| Verify | `/verify docs/specs/wall-art.md` -> qa | Per-acceptance-ID pass/fail/unverified evidence, browser/mesh checks where relevant |
| Review | `/review <diff or PR scope>` -> reviewer | Reproducible correctness findings; read-only |
| Deliver | `/ship <scope>` -> build | Readiness, actual checks, and remaining gaps; publish only when requested |
| Open PR | `/pr [files or task; title/body guidance]` -> build | Verify selected changes, commit on a feature branch, push, and return the PR URL |

Use these stages for meaningful features; small fixes need only relevant steps.
Do not make a separate spec, ceremony, or agent call for every edit. `/design`
is for UI changes; a geometry-only fix does not need a UI design pass.

After a task review, `/pr` authorizes commit, push, and PR creation for the selected
scope. Arguments can name files or the completed task and suggest a title/body;
without arguments, use the completed task in the conversation. Preserve unrelated
changes and review the exact staged diff. Reuse a matching open PR when applicable.
Report local checks and actual CI status separately. This does not authorize merge,
deployment, or the next task. `/ship` remains the general delivery-readiness command.

Keep each decision in one place: the spec states required behavior and acceptance;
`docs/engineering/` owns shared module/data-flow decisions; the implementation
plan explains the technical work. Use `docs/tasks/<feature>.md` for dependencies, files,
contracts, and completion checks. Link to requirements instead of repeating them.
`/plan-implementation` writes the plan and stops with a short review summary. The
user reviews `docs/plans/<feature>.md` and approves it or requests changes. Planning
never continues into coding in the same invocation. A later explicit request to
implement the presented plan counts as approval; a plan file alone does not.
`/implement` requires that approval and stops if the plan or approval is missing.
Keep the plan current; material scope, architecture, or contract changes require
renewed review. Small fixes can use a reviewed inline plan. Read-only plan mode
can explore options; build records the document. Neither phase authorizes delegation.

Documentation follows the same handoff: the spec lists affected document paths,
required changes, and unresolved decisions; the technical plan assigns updates to
tasks. Build drafts shared architecture proposals during planning and applies the
approved decisions and verified setup/usage/status updates during implementation.
Check architecture, product/roadmap, README, and development docs as relevant; avoid
duplicating them in the spec. Record no change when none is needed. A milestone is
not complete while required documentation updates are unresolved.

Resolve blocking contract decisions before implementation. Build starts with
validation and a small headless geometry/export path, then connects the editor.
`npm run check` remains the shared local/CI gate; extend it with app build and
geometry/browser tests as those components are introduced. QA verifies the
implementation; reviewer independently inspects the diff. Build fixes failures
and reruns the affected checks. Neither AI review replaces CI.

### Delegation and handoffs

Invoking a specialist command requests that specialist, not a multi-agent fan-out.
For parallel work, explicitly request delegation from build, for example:
`/implement docs/specs/wall-art.md; delegate frontend and geometry after agreeing
the shared contract`. Build remains responsible for the integrated result.

Each assignment states the spec path, acceptance IDs, input/output contracts,
owned file paths, required checks, and dependencies on other work. Build owns
package manifests, lockfiles, and shared-contract edits during parallel work.
Geometry owns validation/generation/export; frontend owns the editor/preview;
QA owns requested test additions. Assign test paths explicitly to avoid overlap.
Start dependent work only after its contract is stable; a stub is not evidence
that integration works. Specialists return changes and blockers to build without
launching nested agents or overwriting another scope.

Handoff format: acceptance IDs covered; files changed; contract changes requested;
commands/results and artifact paths; blockers and unverified behavior. Verification
may be summarized in the task/PR; no separate report file is required by default.

## Available tools

### Agent responsibilities

- Built-in `plan`: explore requirements and technical options without editing.
- Built-in `build`: own implementation, shared contracts/dependencies, integration,
  fixes, and delivery; perform routine work directly.
- `specifier`: write feature contracts and testable acceptance criteria; edit only
  `docs/specs/`, not application code.
- `frontend`: editor UX, visual design, accessible controls, and browser behavior.
- `geometry`: deterministic generation, collision/printability checks, and export.
- `qa`: verify against acceptance criteria; add regression tests only when requested.
  `/verify` itself is verification-only and does not modify tests or application code.
- `reviewer`: independent, read-only correctness review.

Commands provide repeatable task prompts to these roles. `/spec` now invokes a
specifier with a limited document-editing scope; built-in plan remains read-only.
`/plan-implementation` uses build with a documentation-only task and a mandatory
review stop. `/implement` uses build to execute the user-approved plan.
Use specialists directly or delegate only when requested. Skills supply reusable
procedures; tools execute concrete operations.

### Local checks

project_check runs the same Node entry point as npm run check, without a shell, with
a two-minute timeout. Run npm ci first. CI uses no model API keys or MCP servers.
The validator checks repository conventions, not the complete upstream OpenCode
schema. Validate new config fields against https://opencode.ai/config.json and
current documentation before adding them.

Use existing filesystem/Git tools and gh for GitHub tasks. Existing user-level
MCP connections remain available; no project credentials or machine-specific
paths are configured. Use browser automation for UI work when available and
mesh/slicer tools for geometry verification when needed. Report unavailable
checks instead of claiming success. No custom plugin is needed at this stage.
