# Definition of done, hosting and Codex

## Definition of done

- Acceptance criteria have evidence, including invalid/boundary inputs.
- npm run check succeeds; new runtime features have runnable tests and build checks.
- UI changes include keyboard/error-state checks and a reviewed screenshot.
- Export changes include mesh validation and a slicer import when available.
- Changes are documented; no secrets or accidental generated artifacts are staged.
- Handoff states what changed, what ran, and remaining limitations.

## Hosting direction

Keep the first generator client-side where practical. Avoid a hosted-service
dependency for basic design/export. Add deployment configuration for the actual
target once chosen; do not assume a particular cloud provider. The official
host may monetize under the owner's retained rights in LICENSE.

## Codex pull request reviews

Use the official ChatGPT/Codex GitHub integration. It runs independently of
OpenCode's local reviewer and the deterministic GitHub Actions CI checks.
No OpenAI API key or custom Actions workflow is required for this route.

Account setup (not enabled by adding these files):

1. Sign in to ChatGPT/Codex and connect GitHub. Grant the integration access to
   RogerGMartins/printametric; select only this repository if that is the intended scope.
2. Open https://chatgpt.com/settings/code-review, select this repository, and
   enable Automatic review under Review code. Check personal Automatic review
   preferences and the Review trigger setting as well.
3. Confirm the account's review availability and usage limits before enabling
   automatic runs. This uses Codex account entitlement, not GitHub CI minutes alone.
4. On a representative PR, comment `@codex review`. Confirm a reaction and a
   completed review from the Codex connector. A configured toggle alone does not
   verify end-to-end operation.

Codex reads applicable `AGENTS.md` files, including the root Code Review Rules.
Those rules must be published with the repository changes to be available on
GitHub. Keep CI as a separate gate; AI reviews are advisory and can miss issues.

Setup verified on 2026-10-29 by reloading the repository's Codex settings:

- Repository connected; automatic code review enabled for all PRs, on every push.
- Exhaustive review off to avoid repeated review passes.
- Automatic security review enabled for all PRs whenever code review runs.
- Security reporting thresholds: High for automatic reviews, Medium for manual.

The repository-specific settings override personal review preferences. Settings
verification alone is not an end-to-end test: confirm a completed Codex review on
a representative PR and record its result there. Codex can use the review rules
once the branch containing AGENTS.md is published on GitHub.

Official documentation: https://developers.openai.com/codex/integrations/github
