# Wall art 02 — implementation plan

Status: **Generator 2 is implemented and locally verified, with version-1 compatibility, numbered plans, exclusions and disk-backed exports. The shared gate passes 82 Node tests and 70 browser tests. The accepted timing limitation remains: 120 seconds / 2 GB, with no 4000-part throughput claim. Worker-count investigation remains closed.**

Requirements: [phase 02](../specs/wall-art-layouts.md),
[suite C1–C4](../specs/wall-art.md), and the
[phase-01 checkpoint](../qa/wall-art-core.md#implementation-checkpoint--2026-11-02).
Acceptance references below use the `WA-LAYOUT-AC-` prefix.

## Baseline and decisions

Planning baseline: `feat/wall-art-core` at `135b06f`, including both camera review
fixes. PR #18 was still OPEN when checked for this planning session. Local `main`
does not yet contain phase 01. Merge/rebase coordination is required before starting
phase-02 implementation; this plan does not authorize merging or publishing.
Implementation starts on local `feat/wall-art-layouts`, based on `135b06f`, to keep
phase-02 work out of the still-open phase-01 PR. Reconcile with main before publishing.

User decisions recorded during this planning review (2026-11-02):

| Decision | Selected scope |
| --- | --- |
| Outlines/layouts and size | All four outlines and five layouts; dimensions 80–2000 mm |
| Capacity | Qualify the 4000-part ceiling in this phase, not a 512-part release |
| Relief | Retain X-only taper; all-direction taper stays in phase 03 |
| Identification | Include underside numbering and an orientation mark |
| Compatibility | Retain generator 1 for exact old-file reproduction; explicit upgrade to generator 2 |

The original capacity release gate above is superseded by the
[approved measured-capacity continuation](../investigations/layout-timing.md#measured-capacity-continuation--approved).

Earlier approved core defaults and minima remain the starting point: 500×500 mm,
pitch 50, gap 2.5, base 10, relief 20, top ratio 0.12, seed 1; 1.2 mm material/tip,
0.8 mm inter-part clearance plus 0.01 mm allowance. Keep the Gridline bottom drawer,
client-side CAD, explicit exports and previous-valid-design recovery.

The technical contracts below were approved by the user's explicit “approved” reply.
T1 records these decisions in the owning specs and reconciles their references.
Planning edits only this plan and the architecture proposal; it does not mark
phase-02 behavior as implemented or overwrite the existing spec drafts.

## Scope and release gates

Include exact native outlines, five deterministic partitions, gap offsets,
fragment diagnostics/acknowledgment, stable IDs, numbered 2D lookup, recessed
numbers and direction marks, size shortcuts, and all three assembled exports.
PDF/print kits, bed packing, SVG imports, surface fields, projects and mounting
remain owned by their later specs.

The 512-part point is an internal measurement checkpoint, not the requested release
limit. Qualify 4000 retained components, 100,000 contour-complexity units,
100,000 triangles/part and 2,000,000 total, 200,000 counted CAD operations,
512 MiB estimated geometry memory and 768 MiB measured worker peak ceiling.
Generation watchdog: 120 s. Keep the existing 1 MiB parameter-only file limit and
depth 16; the suite's 16 MiB allowance is unnecessary before embedded assets.
CAD/chord/angular tolerances stay 0.001 mm / 0.05 mm / 5°.

These are limits to verify, not permission to raise constants and claim support.
Derive reachable maxima for each family under the stated size/pitch ranges. Use
real maximum-size designs plus a valid synthetic 4000-component fixture for the
hard limit when an exact count is not reachable through controls. Do not advertise
a fictional UI combination. Exceeding any combined budget rejects the candidate.
The user accepted the observed timing limitation in the continuation below.
Time-limited jobs must fail explicitly and preserve the accepted design. Geometry,
memory and export failures remain blockers; never coarsen curves to pass a gate.

### Early feasibility gates

1. Native intersect/offset must preserve ellipse/circle curves and correctly return
   disconnected components. No faceted replacement of curved STEP boundaries.
2. X-only contraction is not necessarily contained in an arbitrary footprint.
   Radial annular sectors are not convex. Prove solid validity and neighbor clearance
   for the complete relief, not just the gapped bases. Reject an invalid retained
   part; do not clip its relief, rotate its taper, or drop it silently.
3. Distinct engravings remove phase 01's identical-solid optimization. Measure
   numbered, marked solids and STEP peak memory early, including retained accepted
   geometry. No claim that the 100-part timings extrapolate to 4000.
4. Show and review original glyph/arrow fixtures before integrating the editor.
   Geometric validity is separate from physical readability; record the latter as
   unverified until a separately authorized physical check supplies evidence.

## Data and compatibility contracts

### Version dispatch and files

Introduce a tool-local discriminated `DesignDefinition` with exact pairs `1/1`
and `2/2`. Keep the existing file envelope (`formatVersion: 1`, same six top-level
keys). Version 2 parameters add `outline`, `layout`, `straightBoundary`,
`engravingDepth`, `numeralRatio`, and `orientationMark`; seed remains top-level.
Every key is required, including inactive values. Reject unknown/mixed pairs and
fields before any CAD call. Include the version pair in the canonical digest.

Retain the existing v1 validator, limits, generator, IDs and serialization behavior.
Old files open in a labelled generator-1 mode with their existing editable fields
and exports. New layout/numbering controls require **Upgrade design**. Opening a
file must never upgrade it as a side effect.

Upgrade copies the seven original numeric geometry fields and seed, sets rectangle,
square, straight boundary true, engraving depth **0**, numeral ratio 0.34 and
orientation mark false. This preserves the original solid geometry on upgrade;
IDs change to generator-2 keys and the UI explains that numbering changes.
Preview and confirm the candidate before accepting a new unsaved definition.
Keep original file bytes through success/failure, and offer an explicit original-file
download after upgrading. Cancel/failure retains v1. There is no downgrade.

New v2 designs use the approved core numeric defaults, rectangle/square/straight
boundary, engraving depth **1 mm**, numeral ratio **0.34**, orientation mark **true**.
The new physical cuts are visible in the upgrade/new-design explanation, not hidden
changes to v1. `orientationMark` is inactive and retained when engraving depth is 0.

### Canonical layout metadata

Keep shared mesh/export types independent of wall-art parameters. Add tool-local
layout metadata to a wall-art result wrapper rather than importing layout enums
into shared code. It contains nominal outline, accepted base contours, excluded
components, numbering/mark status, actual bounds, version and a geometry-set key.
Contour paths carry directed native curve descriptions (line, arc, ellipse or a
bounded native spline when offset requires one), never kernel handles.

Each part retains shared mesh, bounds, volume, translation, ID and map number.
The local origin is the **post-inset base area centroid**, before engraving;
engraving does not move the origin. Layout metadata maps IDs to footprints,
orientation and `engraved` / `map-only` / `disabled` status with reason.

Keys: square `s:r,c`; hexagonal `h:q,r`; triangular `t:i,j,parity`;
irregular `v:i,j`; radial `d:center` or `d:ring,sector`. IDs prefix these with
`wa-g2-` and a deterministic component suffix. Sort components by centroid Y
descending, X ascending, area descending, then canonical contour encoding for a
complete tie break. Retained map numbers sort by centroid Y descending, X ascending,
then cell/component key. Comparison quantization is for tests, not geometry edits.
Height, engraving and seed changes on nonrandom layouts must not change IDs.

## Geometry pipeline

```text
strict definition → bounded site/cell enumeration → native outline clipping
 → native gap offset → fragment classification → stable parts and numbers
 → X-tapered solids → underside cuts → CAD/clearance/mesh validation
 → accepted meshes + contour/map metadata → explicit selected export
```

### Outlines, lattices and random sites

Use the spec's affine rectangle/ellipse/hexagon/arch formulas and native curves.
Do not constrain aspect ratios. Square partition stays identical to v1.
For point-up hexagons let side `a=pitch/√3`, centers
`(pitch*(q+r/2), 1.5*a*r)`; vertices start at angle 30° and advance 60°.
For triangles use vertices of lattice vectors `(pitch,0)` and
`(pitch/2,√3*pitch/2)` with a vertex at the origin; split each lattice rhombus on
its short diagonal into up/down cells. Fixed indices/parity define keys.
Radial uses the spec's center disk, ring widths, rounded sector counts and +X start;
document ring-index origin and last guard ring in fixtures.

Irregular uses grid tiles centered at `((i+0.5)*pitch,(j+0.5)*pitch)` for integer
indices; each site gets independent X/Y jitter within ±0.3 pitch. Enumerate tiles
intersecting the outline bounding box expanded by one pitch; support neighbors
outside this range are computational helpers, never extra retained cells.
Construct Voronoi polygons by deterministic half-plane intersection in TypeScript,
then create native line wires. No new triangulation dependency is planned.

Use the jitter bound to avoid all-pairs work: every point of the infinite tiled
plane has a site within `R=0.8*√2*pitch`. A site's Voronoi cell lies within radius R;
only sites within 2R can affect it. Start with its R-bounding square and examine
the fixed ±4 tile neighborhood, with distance rejection and sorted-key ties.
T2 must prove the neighborhood bound, compare against an all-sites oracle on small
fixtures, and test outer guards; this optimization cannot change the partition.

Proposed random contract: UTF-8 FNV-1a 32-bit hash of
`wa-g2|layout|<decimal-seed>|<i>,<j>` initializes Mulberry32. Each site takes its
first two unsigned outputs, divides by 2^32, then uses `(u-0.5)*0.6*pitch`.
All integer mixing uses explicit unsigned 32-bit operations and `Math.imul`.
For each draw, increment state by `0x6D2B79F5` modulo 2^32, then compute
`t=imul(state^(state>>>15),state|1)`,
`t ^= t + imul(t^(t>>>7),t|61)`, and return `(t^(t>>>14))>>>0`.
This keyed stream prevents iteration order or an added site from shifting others.
Other future domains use distinct names; only the layout domain is implemented now.
Freeze these computed draft vectors for key `0,0` in T1 tests:

| Seed | X uint32 | Y uint32 |
| --- | --- | --- |
| 1 | 3194330800 | 1565438069 |
| 5000 | 3837443427 | 2391406162 |
| 9999 | 4253378167 | 4224923447 |

### Clipping, offsets and fragments

Clip before gap inset. Only rectangle + hexagonal/triangular + straightBoundary=false
keeps whole cells selected by centroid; show their actual overflow. All other cases
clip, retaining inactive toggle values with an explanation. Radial obeys every outline.

Use the pinned Replicad/OCCT planar intersection and inward offset, with explicit
ownership/cleanup. Use geometric inward offsets, not centroid scaling for gaps.
Specify offset joins and normalize seams/orientation deterministically in T2 fixtures;
use intersection/miter joins for straight convex corners and native trims for curves.
Unexpected failed offsets are errors, not an excuse to classify a part as tiny.
Split and identify disconnected components after clipping and again after offset.

Remove only components below area 4 mm² or material span 1.2 mm. Record parent key,
location/contour, area and reason even when offset collapses a genuinely tiny region.
Boundary values exactly 4 and 1.2 remain eligible; use native measures and bounded
numerical uncertainty, not rounded UI values. A numerically ambiguous threshold
fails with context instead of switching between kept/dropped results by platform.
Define span as minimum supporting-line width for convex components; for nonconvex
annular components additionally check wall/neck clearance between nonadjacent
boundary branches. T2 must freeze branch-adjacency and curved-distance fixtures;
bounding-box width alone is insufficient. All-removed and unsupported retained
top geometry fail while preserving the previous accepted design.

### Solids, numbering and orientation

Extrude the post-inset footprint for the base. At relief height >0, transform each
top contour by `(x,y) → (topRatio*x,y)` in centroid-local coordinates and use matched
native ruled lofts, then fuse with the base. Zero relief makes only the plinth;
ratio 1 uses a straight extrusion. Validate holes/components, top span and complete
solid clearance. Use an XY AABB spatial index to find possible neighbors, then native
solid distance/intersection checks with the 0.81 mm clearance requirement. Overlapping
XY projections are candidates, not automatic collisions. No quadratic full-set scan.

Propose original seven-segment outline digits, authored as fixed polygons in a
6×10-unit cell, 1.6-unit strokes and 1-unit inter-digit advance gap. Record each
digit's segment mask and exact polygons as source fixtures, unioning bars before
cutting. This avoids font downloads, system metrics and new font licenses.
The 0.8 mm stroke minimum means this glyph set needs height ≥5 mm even though the
spec's general absolute floor is 3 mm. Show map-only IDs when it cannot fit.

The orientation mark is a recessed arrow, not an outer-edge notch. It points toward
assembly +Y and is shown with that convention in the numbered map. Author one
4×5 mm arrow polygon with a 0.8 mm shaft and a 0.8 mm gap above the number block.
Text and arrow share engraving depth; their footprint must keep 1.2 mm edge clearance
and cuts must leave 1.2 mm residual floor. Backside construction flips text/arrow
through local X so the underside is readable after that physical turn.

Try centered number+arrow placement in the post-inset interior with a deterministic
interior-anchor fallback for a nonconvex sector. Select the largest fitting glyph
height no larger than requested, on a documented 0.05 mm decrement lattice; never
below the stroke-constrained minimum. Use native containment, not a text bounding
box alone. When the requested combination cannot fit, leave both cuts absent,
report map-only status and show its contour/rotation in the lookup. Disabling the
mark can permit numbers alone. Depth 0 means intentionally unengraved, not a warning.
Every retained part stays present. T3 fixtures freeze 1/6/9/10/99/100/999/1000/4000,
underside reading direction, asymmetric contours and mark-disabled cases.

## Worker, export and UI integration

The user approved the rendered contour, digit and orientation-mark review sheet
with “yes” on 2026-11-03. Evidence is
`artifacts/wall-art-layouts/fixture-review.{html,png}`, generated by
`scripts/render-layout-fixtures.mjs`. This completes the visual fixture review gate
and authorizes T4/T5 integration under the measured-capacity continuation below.
Physical print readability remains unverified.

Dispatch by definition version in the existing worker; no second worker pool or
framework. Make generation/export budgets version-specific. Preserve v1 limits.
Preflight counts cells/sites/contour complexity and estimated operations before
CAD, then count actual components, operations, triangles and buffers during work.
Native operations that cannot be interrupted remain protected by the main-thread
watchdog. Report coarse stage/count progress between bounded batches, never fake
percentage progress for one blocking operation.

Include accepted native state, candidate, copied contours/meshes, native writer
allocations, XML strings, UTF-8/ZIP buffers and download bytes in resource accounting.
T3 measures before/after each expensive stage and calibrates estimates. If two native
revisions cannot fit, stop for review of a recovery-based replacement strategy;
do not discard accepted CAD silently. Keep STEP-worker retirement after export.
Streaming 3MF XML into fflate ZIP chunks is the preferred bounded replacement for
the current all-strings-at-once writer. Exporters receive explicit bounded policy
from the caller; no shared import of tool constants. Remove the current hard-coded
500,000 triangle limit only through version-aware checks, not an unbounded writer.

Exclusion acknowledgment is session state keyed to the canonical excluded-set
description, not a blanket boolean or an imported file flag. It gates model export
in both client and worker for the captured revision. Unchanged exclusions can retain
acknowledgment across pure height edits/restoration; changed exclusions require a new
action. Stale warnings cannot authorize a newer revision. Parameter JSON save is
still available; it contains no pre-authorized acknowledgment.

Extend the existing bottom drawer: common dimensions, size actions, outline/layout;
advanced pitch/gap/boundary, base/relief/top and numbering/mark controls. Use labelled
native selects, checkboxes and numeric fields. Width/height shortcuts submit one
candidate. Invalid drafts remain editable; failed imports keep the current fields
and accepted model. Keep warnings/recovery outside the collapsed drawer.

Add **3D / Numbered plan** as preview-only controls in Design. The 2D SVG uses
accepted contour data, with +Y up and explicit assembly/front versus underside
reading notes. Show exclusions with a non-colour-only treatment and a count.
Provide a paged/filtered keyboard part lookup so 4000 entries do not become 4000
Tab stops; selected entry shows ID, number, outline and numbering/mark status.
SVG annotations are preview-only and are never printable solids. Keep Assembly
and Print layout placeholders until their actual workflows ship.

Review screenshots at desktop, 320 px and genuine 200% zoom, both themes. Preserve
current camera once-only/clipping regressions, focus recovery, modal behavior,
stable canvas bounds and no-WebGL controls/export fallback.

See [ordered tasks and dependencies](../tasks/wall-art-layouts.md).

## Verification and documentation handoff

- Test all 20 outline/layout combinations, each applicable boundary mode, seeds
  1/5000/9999, 80×2000 and 2000×80, each shortcut, and every numeric boundary.
  Separate valid contour coverage from valid final relief: test successful zero-relief
  fixtures and explicit unsupported-top failures where the X taper cannot be safe.
- Validate native solids and shared meshes, positive volume, winding, topology,
  holes, minimum material, clearance and actual bounds. Independent readers check
  all families and asymmetric two-part placement; inspect analytic curved STEP faces.
- Measure 5 cold / 20 warm runs at default, 512 and the qualified upper workload.
  Targets: 512 ≤30 s and 4000 ≤120 s p95; input/cancel acknowledgment ≤200 ms.
  Use the recorded Windows 11 integrated-GPU profile and pinned Chromium; record
  CPU, RAM, renderer and kernel. Report median/p95, startup and worker/native/buffer
  memory separately. Do not label WASM capacity as the complete worker heap.
- Include generation and all export formats at the upper tier, accepted+candidate
  overlap, repeated regenerate/export/cancel/retry cycles, allocation and writer
  failures, worker death and missing WebGL. A 120 s watchdog requires scoped browser
  test timeouts above 120 s; ordinary tests keep their current bounds.
- Keep portable regressions in `tests/`; local generated models, captures and timing
  reports go under `artifacts/wall-art-layouts/`. CI must not depend on those artifacts.
- Offline OrcaSlicer checks use `--arrange 0` to verify assembly placement. Physical
  readability, touch and screen-reader evidence remain separately reported and never
  inferred from meshes or screenshots. Do not start a print without authorization.

| Document | Required implementation update |
| --- | --- |
| `docs/specs/wall-art-layouts.md` | T1 records chosen tier, X taper, original glyph/arrow rules, version/upgrade table, 1 MiB file policy and precise fixture contracts; T6 records actual evidence/status. |
| `docs/specs/wall-art.md` | T1 records generator-2 random vectors, version compatibility, 4000 qualification commitment and orientation option/case coverage; T6 distinguishes qualified limits from proposals. |
| `docs/specs/wall-art-core.md` | Link preserved v1 behavior and explicit upgrade; retain historical core evidence. |
| `docs/specs/wall-art-shape-surface.md` | Retain later all-direction taper; correct the assumption that all phase-02 footprints are convex, since radial sectors can be nonconvex. |
| `docs/specs/wall-art-editor.md`, `wall-art-projects.md`, `wall-art-print-kit.md` | Reference the implemented plan/lookup, numbering orientation, exact versions and original-byte retention; leave richer editor, history/library and printable documents in their phases. |
| `docs/architecture.md` | Promote the proposal only after approved implementation; record actual version dispatch, canonical contour metadata, acknowledgment and bounded export accounting. |
| `docs/product.md`, `docs/mvp-roadmap.md` | Reconcile the current after-MVP placement of expanded outlines with this approved next-phase scope; report actual qualified capacity, not just dimensions. |
| `README.md`, `docs/development.md` | Actual controls, old-file upgrade, nominal/actual size, map-only/arrow convention, memory/debug/qualification and slicer reproduction. |
| `docs/specs/website-foundation.md` | Update Design's controls and numbered plan availability; preserve shell and historical foundation evidence. |
| `LICENSE`, `THIRD_PARTY_NOTICES.md`, `public/licenses/` | No change planned: original glyph polygons and existing pinned dependencies. Revisit notices only if dependency scope is separately approved. |

## Planning verification and approval stop

Current code, package pins, worker lifetime, version-1 schema, shared writers and
browser discovery were inspected. Replicad documentation and installed type
declarations expose planar intersection/offset and directional stretch; this is API
research, not proof that all proposed curved fixtures work. The random draft vectors
above were computed with a standalone Node expression; no application files changed.

Planning gate passed with Node 24.15.0:
`npx --yes --package=node@24.15.0 -c "npm run check"` completed scaffold validation,
both typechecks, production build, 30 Node tests and 56 Chromium browser tests
(57.4 s for browser tests). These verify the phase-01 baseline, not the proposed
phase-02 features. Existing large-bundle and Emscripten browser-external warnings
remain; no application, dependency or configuration changes accompany this plan.

Review the proposed arrow/glyph fit, no-cut upgrade defaults, numbered-plan location,
and the 4000-part stop gate. Exact native offset/nonconvex-span fixtures and large-tier
measurements are explicit T1–T3 gates, not claimed completed work. A material change
to these contracts requires renewed review. Approve this plan or request changes;
implementation starts only in a later invocation.

See [verification checkpoints](../qa/wall-art-layouts.md).

## Capacity revision — approved

The user explicitly approved this revision with “yes” after reviewing the proposed
native snapshots, bounded batches and temporary disk-backed exports. Execute the
feasibility tasks below; retain their stop gates and the original 4000-part goal.

### Findings and limits of the evidence

The original all-live-solids/all-in-memory-export approach has two separate risks:

1. **Native heap growth.** Stage instrumentation records the nine heap expansions
   in the 342-part failure during meshing. This locates the allocation pressure,
   not the retained allocation's owner. Repeating one plain or recessed solid's
   meshing, extraction or validation 512 times stays at 100 MiB. Creating and
   releasing a fresh recessed solid each time reaches 127.0625 MiB with meshing,
   or 199.0625 MiB with validation instead. Therefore neither a blanket mesher leak
   nor retained output solids alone is an established root cause. Do not claim a
   fix based on allocator capacity, force garbage collection in production, or
   rely on finalizer timing.
2. **Output size.** The synthetic 32-part sample numbered 3969–4000 produces
   **7,073,887 bytes of native STEP**. A simple 125× extrapolation is about
   **884 MB**, already above the 512 MiB in-memory budget before CAD, meshes and
   copies. This is an estimate from one fixture, not a measured 4000-part output.
   Worker recycling alone cannot solve this export-buffer problem.

The installed `BinTools.Write/Read` bindings successfully round-trip those 32
numbered solids, with solid validation and CAD/mesh volume agreement. Their native
snapshots total **1,386,934 bytes**, or **215,080 bytes** with existing fflate gzip.
Compression is byte-for-byte reversible. This suggests a compact retention route,
but does not yet prove curved topology, cross-worker restoration or all layouts.
The same probe finishes at 199.0625 MiB WASM capacity and 483,491,840 bytes sampled
controller-plus-worker RSS. It takes 4.90 s including initialization and STEP;
generation/archive validation alone takes 2.66 s. Earlier runs were slower.
These measurements do **not** establish the 120-second 4000-part target; throughput
optimization is required before claiming the proposed architecture is sufficient.

Reproduction sources: `scripts/diagnose-wall-art-memory.mjs` and the extended
`scripts/qualify-wall-art-layouts.mjs`. Metadata is under
`artifacts/wall-art-layouts/isolated-memory.json` and
`native-capacity-32-from-3969.json`. These are optional diagnostics, not CI fixtures.

### Proposed architecture changes

Keep all four outlines, five layouts, numbering, orientation, versions and export
formats. Keep the 4000-part ceiling, existing tolerances, 512 MiB estimate,
768 MiB measured peak, 120-second watchdog and previous-valid-design behavior.
Keep the installed kernel for the first feasibility pass. A kernel rebuild or
upgrade still needs a separate source/license/dependency proposal and approval.

```text
accepted snapshot: parameters + canonical meshes + compressed native CAD chunks
                                  |
candidate batches -> validate -> provisional snapshot -> atomic acceptance
                                  |
explicit export -> restore one CAD chunk -> native STEP chunk -> streamed file
```

The snapshot remains native CAD, not reconstruction from display triangles.
The approved changes are:

- **Retain compressed native snapshots instead of all live v2 CAD handles.**
  Each snapshot is immutable and contains the pinned kernel/archive version,
  definition digest, part IDs, canonical contour/mesh metadata and checksums.
  It is private session memory, not a new user design-file format. Keep both the
  accepted snapshot and provisional candidate within the combined memory budget.
  Reject a candidate without releasing the accepted snapshot. Failed restore,
  cancel or timeout must preserve the previous design and its export source.
- **Use one bounded native batch at a time.** Start experiments at at most 32
  engraved parts, lower the batch size for measured complexity, and terminate each
  batch worker after transferring its owned output. Await termination before
  starting another native heap. No simultaneous kernel pool. Measure every
  retained/copy/decompression buffer; batch size is not itself a memory proof.
  Whole-assembly clearance needs a separate spatially indexed pass restoring
  neighboring native parts in bounded groups. It cannot be skipped at a boundary.
- **Stream large exports through a temporary browser file.** The origin-private
  file system (OPFS) supplies a disk-backed file during an explicit export only.
  Propose a 2 GiB temporary-storage ceiling, separately from RAM; qualify maximum
  fixtures against it before accepting this as a supported export limit. No
  automatic project persistence. Enforce quota, secure-context and API checks;
  expose a clear failure if unavailable. Keep existing in-memory export only when
  its complete allocation fits the budget. Do not silently reduce part count or
  emit partial files. Storage-dependent large exports must be documented before
  they become a user-facing capability.
- **Produce one standard native STEP file from bounded native fragments.**
  Investigate a strict streaming STEP Part 21 assembler for the pinned writer's
  emitted subset. Preserve all native entities, names, millimeter contexts and
  assembly placements. Remap entity IDs and references outside quoted strings
  and comments; require matching schemas and reject unsupported constructs.
  Do not concatenate fragments blindly or convert them to meshes. Native-reader
  round trips and adversarial lexical fixtures gate this path. If assembly
  preservation cannot be proved, stop and review the export design.
- **Keep final output disk-backed.** STEP assembly and 3MF ZIP output must not
  materialize an entire output string, byte array or copied Blob in RAM. Measure
  browser download memory using the disk-backed File. Define the file/URL lifetime
  before implementation: cancellation/failure removes partial files; successful
  downloads retain their source until safe release. Provide explicit cleanup and
  recover abandoned export files on the next explicit export. Abrupt browser
  termination can leave temporary bytes; disclose that lifecycle instead of
  promising immediate deletion. Test simultaneous tabs without deleting another
  tab's active export. Temporary storage is limited to explicit export work.

API reference: [MDN origin-private file system](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system).
Synchronous access handles run in dedicated workers; close them before obtaining
the download File. API documentation is not evidence that download memory or
cleanup behavior meets these limits in the supported browsers; R3 measures that.

### Revised tasks and stop gates

The original full-tier timing gate in this section is superseded by the
[approved measured-capacity continuation](../investigations/layout-timing.md#measured-capacity-continuation--approved).
All native correctness, bounded storage and recovery checks remain required.

Perform R1–R3 before committing to the remaining headless T2/T3 work. If those
probes pass, complete T2/T3 and R4 together; they supply the real layout fixtures
needed for qualification. **T4–T6 editor integration stays blocked until R4 passes.**
Build owns these tasks; this revision authorizes no delegation. Experimental
helpers stay in `scripts/`/test support until their gate passes; the editor stays v1.

| Task | Work and owned paths | Required evidence / stop condition |
| --- | --- | --- |
| R1: native lifetime and throughput | Extend `scripts/diagnose-wall-art-memory.mjs` and capacity probe with fresh-shape ownership isolation, bounded batches and four-digit cases. Compare explicit native pocket construction with Boolean cuts only if needed, preserving the same solid. | Localize growth sufficiently to bound a batch without forced GC. Validate analytical volume, closed meshes and dimensions. Measure batch startup and per-part costs; do not extrapolate a small success into a tier claim. A required kernel change returns for review. |
| R2: exact native snapshots | Add experimental snapshot round-trip fixtures in `tests/support/` and probe scripts; cylinder, ellipse/arch trims, nonconvex radial part, engraving, nonzero placements and mixed part IDs. | Fresh-worker restore preserves native surface types/topology, volume, scale and placements; checksum/version corruption fails atomically. Measure accepted + candidate + active batch + UI copies. Prove clearance across batch boundaries. Keep user JSON unchanged. |
| R3: streamed export feasibility | Prototype STEP fragment assembly, bounded 3MF output and disk-backed browser download in isolated script/fixture scope. | Independent STEP readers and Orca `--arrange 0` accept the assembled result; names, curves, units and positions survive. Lexer tests cover strings containing `#`, escaped quotes, comments, forward references, dangling IDs, schema mismatch and truncation. Verify actual Chromium/Firefox download, quota denial, cancellation, cleanup, multi-tab ownership and memory. No production storage change before this gate. |
| R4: qualify the requested tier | Complete the headless T2/T3 layout/solid paths, then run the original 512/4000 fixtures with all resource costs, accepted/candidate overlap, neighbor checks and selected exports. | 512 p95 ≤30 s, 4000 p95 ≤120 s, input/cancel acknowledgment ≤200 ms, full memory/disk limits; 5 cold and 20 warm runs on the approved profile. Generation and selected export timings reported separately, each within its watchdog. A failure pauses work for another decision; no silent limit increase or tolerance reduction. |
| R5: integrate only the proven route | Reconcile T4 ownership/protocol/export contracts and owning specs, then resume T4–T6 in dependency order. | All original acceptance IDs remain required. Update architecture, development, project/file-lifetime and export documentation. Integrate snapshots/storage into the editor only after R1–R4 pass; keep v1 reproduction exact. |

The native snapshot and disk-backed export route is a **candidate**, not a promise
that 4000 complex engraved parts meet the existing timing limits. Approving this
revision authorizes the bounded feasibility work and its proposed retention/storage
contracts; it does not approve a kernel change, reduced release tier, larger memory
budget, changed geometry, commit, PR or deployment. Stop after the feasibility
results if any original gate still fails.

Revision verification: `npm run check` under Node 24.15.0 passed scaffold validation,
both typechecks, production build, **34 Node tests and 56 Chromium tests** (6.0 min
for browser tests). This confirms the current partial implementation and phase-01
regressions; it does not qualify the proposed batching, snapshots, streaming or
4000-part capacity. The user subsequently approved the revision as recorded above.

Historical evidence: [layout-trials](../investigations/layout-trials.md).

Historical evidence: [layout-timing](../investigations/layout-timing.md).
