# Stack, module boundaries and data flow

# Application architecture

Decision: start with a client-side TypeScript application. The first product is
an interactive model editor; generation and downloads can run in the browser.
This keeps hosting simple and compute costs low while supporting personal local
use. These are implementation decisions, not claims about code already shipped.

## Selected stack

| Layer | Choice | Reason |
| --- | --- | --- |
| UI | React + TypeScript | Accessible forms, editor state, and reusable controls across tools |
| Build/dev server | Vite | Fast development and portable static production output |
| 3D preview | Three.js + React Three Fiber | Three's geometry/rendering ecosystem with React-managed scene lifecycle |
| Styling | Plain CSS, native HTML controls | Responsive original UI without a component-system dependency |
| Geometry | TypeScript generators with Replicad / OpenCascade.js WASM | Retain CAD solids for native STEP; tessellate those same solids for rendering and printing |
| Export | STEP from CAD solids; binary STL and standard 3MF from tessellation | All three formats are required; preserve units and part identity across adapters |
| Saved designs | Versioned JSON files | Portable, local save/load without accounts or a database |
| Tests | Node's built-in runner; Playwright for browser flows | Keep the existing runner for geometry; exercise the real editor and downloads |
| Hosting | Static build on the owner's web server | No application server needed for the initial generator |

Install application dependencies with the first runnable slice, not merely to
declare the architecture. Pick compatible stable versions and commit the root
npm lockfile. React, react-dom, and React Three Fiber must have compatible majors
(the documented React 19 pairing is Fiber 9). Check current peer dependencies
when installing rather than independently choosing each package's latest version.
Use current Node 26 (at least 26.12.1) for development and CI, matching the Node 26
types. `.node-version` selects the runtime major. The existing OpenCode SDK is
development tooling and must not enter the browser bundle.

STEP changes the earlier mesh-only decision: the canonical model must retain
boundary-representation (B-rep) solids, not just triangles. Replicad is the
recommended high-level API over OpenCascade.js. Verify exports during generator
implementation as described below. Mesh-to-STEP conversion is not equivalent.

## Data flow and boundaries

```text
form drafts / imported JSON
          |
          v
parse + validate + enforce generation budget
          |
          v
versioned parameters + explicit seed
          |
          v
deterministic CAD generator -> validated canonical B-rep solids
                                   |
                                   v
                              tessellation -> refreshed preview

explicit Export/Download click -> snapshot accepted generation + selected format
                                   |
                                   v
                        validate + serialize STEP, STL, or 3MF
                                   |
                                   v
                              download file
```

The UI owns uncommitted text inputs, selection, camera, and loading/error state.
It must not treat a draft such as an empty numeric field as a valid parameter.
Failed imports preserve the previous valid design. Export must correspond to
the displayed accepted design, never a stale asynchronous generation result.
Mark pending changes clearly and disable export while a result is stale/invalid.

Parameter changes refresh geometry and the 3D preview, coalescing rapid edits and
discarding stale results. They must not generate STEP/STL/3MF files or invoke
export serialization, packaging, or download creation. Only an explicit
Export/Download action starts that work, and only for the selected format.
Load format-specific export code on demand where practical. Reuse the accepted
solids/tessellation rather than rerunning the generator merely to serialize them.

An export captures the accepted generation ID, parameter snapshot, and format
at click time. Subsequent edits must not silently retarget that export; retain
its source objects until it completes or explicitly cancel it. Show exporting
and failure states, prevent duplicate submissions, and release temporary bytes
and download URLs afterward. Verify that edits invoke no file exporters and that
one click exports the selected format from the captured generation.

The geometry layer validates parameters at its public boundary; HTML limits do
not protect imports. Keep pure parameter validation separate from CAD operations.
Generators use explicit parameters and seeds, with no React state, renderer,
global randomness, or current time. Keep geometry checks runnable without a GPU.

CAD solids live in a dedicated Web Worker, with stable part IDs, units, and
generation IDs. Send serializable mesh arrays and metadata to the UI rather than
WASM handles. The worker exports from the same accepted generation. Release
superseded kernel objects as well as old GPU buffers. Specify linear/angular
tessellation tolerances so mesh approximation of curved CAD surfaces is bounded.

The preview adapter constructs Three BufferGeometry from the solid's tessellation. Lighting,
materials, outlines, grids, and selection effects are preview-only. Use on-demand
rendering when idle, invalidate on camera/control changes, and dispose of replaced
GPU resources. Provide an understandable error if WebGL is unavailable.

Export adapters consume only the intended canonical solids or their validated
tessellation. Do not serialize the viewport scene, helpers, or display-only offsets.
For multi-part designs, the spec must distinguish assembly transforms from
print-bed transforms. Check all baked transforms and output dimensions.
**STL has no unit metadata or colours**: encode coordinates numerically in
millimeters, label the download accordingly, and verify dimensions in a slicer.
The selected STL serializer must consume the shared mesh arrays rather than
independently remesh at an undocumented tolerance. Three's STLExporter is an
available adapter; it serializes surfaces, not repair or printability certification.

**STEP** must contain valid CAD solids with explicit units, preserving analytic
surfaces where the generator uses them. STEP is CAD interchange, not the original
parametric feature history; the versioned JSON remains our editable source design.
**3MF** must be a standards-compliant model package with explicit millimeter units,
part objects/IDs, and transforms. Select and test a 3MF writer separately; do not
assume Replicad or Three's STLExporter writes it. A general 3MF model is not a
Bambu/Orca project with printer profiles, plate setup, filament assignments, or
sliced toolpaths. Colour/material extensions need explicit slicer compatibility tests.

Saved JSON must identify the generator, format/generator versions, parameters,
and seed. Reject unknown versions and oversized files before costly work; do not
silently reinterpret older designs. Define tolerances for numerical reproducibility
across supported runtimes. Introduce migrations only when a version actually changes.

## Implementation shape

Use one application and one package/lockfile. Create these modules as needed:

- `src/app/`: application startup coordination, navigation, theme, and Help/About.
- `src/tools/<tool>/`: each tool's UI, parameters, validation, and generator.
  Wall-art code uses `src/tools/wall-art/geometry/` and
  `src/tools/wall-art/editor/`; printable algorithms never depend on React.
- `src/shared/`: tool-independent workspace UI and types, reusable geometry
  infrastructure and format writers under `shared/geometry/` and `shared/export/`.
  Shared exporters consume canonical contracts, not a particular tool's parameters.
- `tests/`: headless geometry tests and browser journeys.

Dependencies flow from `app` to `tools` and `shared`, and from `tools` to `shared`.
Shared code imports neither `app` nor a tool; tools do not import each other.
App composes tools with shared components through explicit props and contracts.
Keep tool-specific code local; move it to shared only when it has a clear common
responsibility. Avoid generic `utils` dumping grounds, tool registries, plugin
systems, and layers that only forward calls. Create folders when they contain code.

```text
app (shell and composition)
 ├── tools/wall-art (tool-specific content, editor and generator)
 └── shared (common workspace UI, types and CAD/export infrastructure)
tools/wall-art ──> shared
```

The shell connects each tool to common capabilities; shared code stays independent.

These are boundaries, not a request to create empty folders or a plugin framework.
Follow the website-first [MVP roadmap](../mvp-roadmap.md). Open directly into the
wall-art workspace; add a catalogue when more tools justify it.
React state is sufficient initially; a global state library needs a concrete use.
