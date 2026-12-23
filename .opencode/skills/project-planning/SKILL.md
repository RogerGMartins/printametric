---
name: project-planning
description: Plan, implement or resume a Printametric feature with approved decisions, linked tasks and focused evidence.
---

1. Resolve the feature through docs/specs/README.md, docs/plans/README.md and
   docs/tasks/README.md. Ask if ambiguous. Inspect relevant headings, contracts and
   local rules only. A reviewed inline plan suffices for a small fix.
2. Planning: build links docs/plans/<feature>.md to docs/tasks/<feature>.md and
   back, and updates both indexes and the spec index as needed. Keep scope, decisions,
   interfaces and approval in the plan. Use task rows: stable ID, dependencies,
   acceptance IDs, owned paths, completion checks and status (pending, active,
   blocked or done). Include documentation impacts. Stop for explicit user review.
3. Implementation: confirm the user approved this revision. A later explicit request
   to implement the reviewed plan counts; a file or status alone does not. Record
   approval. Stop for renewed review on material scope, contract or architecture changes.
4. Resume from the requested ready task, its dependencies and linked decisions.
   Resolve blockers first. Build owns status and integration. Delegate only on explicit
   request, with exclusive files and shared contracts owned by build.
5. Update status after verification. Link substantial evidence in docs/qa/<feature>.md
   and update its index. Hand off task and acceptance IDs, files, commands and results,
   gaps, blockers and next ready ID. Keep raw logs out of plans and tasks.
