# Impeccable and Gridline

## Impeccable design tooling

Impeccable is installed project-locally in `.opencode/skills/impeccable/` with an
OpenCode command at `.opencode/commands/impeccable.md`. The skill reports 4.8.0;
the downloaded engine reports v0.1.18. The command uses the current `skill` tool's
`id` argument and retains project approval gates. Automatic hooks are not enabled.
The upstream Apache license and third-party notices accompany the skill; the
application's root LICENSE is unchanged.

The installation used
`npm exec --yes --package=impeccable -- impeccable install --providers=opencode --scope=project --no-hooks --yes`.
The launcher can download its engine on first use. Downloaded binaries under
`scripts/bin/` and `.impeccable/` runtime state are ignored. This does not add an
application dependency. Review installer updates before replacing the local
command adaptation or license notices.

The approved Gridline composition now runs at `/` on the application server.
Contour, Gallery, Conventional, Quiet studio, the comparison wrapper, and the
standalone Gridline study are retired. Historical captures and detector output
remain ignored under `artifacts/`; they are evidence, not runnable UI alternatives.
Impeccable tools and licenses remain installed. `docs/product.md` is the product
source of truth; the [foundation spec](../specs/website-foundation.md) records the
accepted Gridline visual contract. No separate DESIGN.md is maintained.

Gridline evidence is local under `artifacts/gridline-application/`: `verify.mjs`
runs the size matrix, Firefox journeys, forced colors, storage/download sentinels,
and genuine Chromium zoom using the retained T6 test extension. `audit.mjs` measures
rendered contrast and inspects the production module graph. Serve the current build
on port 4473 before running these local evidence scripts. The portable regressions
live in `tests/browser/` and run through `npm run check`; no artifact file is required
by CI. At constrained heights, document and panel scrolling are intentional. Compare
canvas bounds in document coordinates so scrolling is not mistaken for resizing.
