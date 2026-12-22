---
description: Define the editor UX and visual direction for a feature before UI implementation.
agent: frontend
subtask: true
---

Design the UI for this spec or feature: $ARGUMENTS

Read relevant UI requirements and shell contracts via docs/README.md. Update the UI section
in docs/specs/<feature>.md: layout, visual direction, control labels and units,
keyboard behavior, narrow-screen adaptation, and loading/error/export states.
Include a simple text wireframe and map UI decisions to acceptance criteria.
If no spec exists, return the missing decisions for /spec rather than silently
inventing a separate product scope. Do not implement application code, install
packages, or change geometry contracts. Return the spec path and UI handoff.
