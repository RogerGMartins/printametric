---
description: Run project checks and report acceptance-criteria evidence.
agent: qa
subtask: true
---

Verify this scope (or the current changes): $ARGUMENTS

Find scoped checks via docs/guides/README.md and docs/qa/README.md. Run npm run check.
Use relevant acceptance IDs to select extra build, browser, geometry or slicer checks.
Run available checks and report pass/fail/unverified evidence per acceptance ID.
This command is verification-only: do not edit implementation, tests, or expected
outputs. Report reproducible failures to build for correction, then recheck fixes.
