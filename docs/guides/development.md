# Runtime and setup

## Dependency follow-up (2026-10-29)

The OpenCode SDK brings four high-severity npm audit findings
through its Zod and Effect/TOML dependencies (resource-exhaustion advisories).
There is no compatible SDK upgrade reported by npm audit; its proposed fix is
an old SDK downgrade. Do not use audit fix --force blindly. Track an upstream
SDK release with corrected dependencies. These packages support development
tools; they are excluded from the application bundle. There is no deployed app.
Node 26.12.1 or newer within 26.x is the supported development runtime. It also
satisfies the SDK's transitive ini engine requirement without the previous warning.

## Current stack

Installed tooling: Node.js 26, npm, TypeScript, Node's built-in test runner, and
YAML parsing for configuration checks. T1 installs React 19.3.1, Vite 8.3.5, and
the official React plugin 6.1.2. T5 adds Playwright Test 1.64.1 and its pinned Chromium.
The installed geometry stack uses Three.js 0.187.0 / React Three Fiber 9.8.2 for
preview, Replicad 1.2.0 / replicad-opencascadejs 1.1.0 for worker-owned native CAD,
and fflate 0.8.3 for standard 3MF packages. Independent STEP tests use occt-import-js
0.0.23; STL/3MF tests use Three's independent readers.
See [architecture.md](../architecture.md) for boundaries and the export feasibility gate.
T1–T4 implement the shell, state/browser adapters, responsive workspace, navigation,
display controls, themes, and Help/About dialogs. Phase 01 adds the blade generator,
JSON files and assembled exports. Gridline is the single application UI; the
standalone studies are retired.
Keep one root npm lockfile; run installs from the root. The root dev dependencies
declare the official plugin SDK for typechecking. OpenCode may generate its own
.opencode/package.json and Bun lockfile matching its installed version; these
machine-managed files are ignored so startup cannot invalidate the npm lockfile.

`.node-version` selects Node 26 for CI and compatible version managers, while
`package.json` requires at least 26.12.1 and restricts the major to 26. Keep
`@types/node` on major 26 alongside the runtime. After changing your local Node
installation, reopen terminals/OpenCode and confirm `node --version`, then run
`npm ci` and `npm run check`. Updating type declarations alone does not install Node.
