# Layout pipeline and worker budgets

### Wall-art layouts — approved implementation in progress

The user approved the [phase-02 plan](../plans/wall-art-layouts.md) on 2026-11-02.
The planned extensions follow these boundaries. Headless geometry helpers now
implement small tested portions; the editor and aggregate generation/export route
remain pending. These are not measured production capacity claims.

- Keep exact version-1 generation alongside a version-2 definition and generator.
  Dispatch through a tool-local tagged definition; old files retain their original
  geometry until an explicit upgrade. Upgrade preserves original bytes and creates
  a new unsaved revision. Shared exporters remain independent of tool versions.
- Layout algorithms, native clipping/offsets, random site streams, component keys,
  engraving and orientation metadata belong to `tools/wall-art/geometry/`. The
  tool result adds accepted contours and numbering/exclusion metadata around the
  shared mesh contract. The 2D numbered lookup consumes these accepted contours;
  neither the renderer nor an SVG approximation constructs printable geometry.
- Preserve the existing worker epoch/revision and previous-valid-result protocol.
  Exclusion acknowledgment is bound to the actual exclusion set and captured
  revision, checked in both client and worker before model export. Saved parameters
  do not carry consent. Worker restoration cannot authorize a changed exclusion set.
- Pass explicit, validated export budgets to shared writers. Qualify the requested
  4000-part tier with distinct engraved solids, accepted/candidate overlap, native
  writer allocations and bounded 3MF XML/ZIP serialization. Preserve per-version
  limits and STEP-worker retirement. Do not confuse WASM capacity with complete
  worker memory or advertise a tier from part-count validation alone.
- App continues to compose the existing bottom drawer and preview slots. Tool-owned
  3D/numbered-plan controls and accessible part lookup add no route, side inspector,
  storage service, second kernel pool or generic plugin abstraction.

The original retention/export approach failed the early capacity gate. The
[capacity revision](../plans/wall-art-layouts.md#capacity-revision--approved)
proposes immutable compressed native snapshots, one bounded CAD batch at a time,
and disk-backed streamed exports. **The user approved that revision on 2026-11-02.** It changes
v2 accepted-model ownership and adds temporary export storage; neither behavior is
implemented. The installed kernel and current v1 worker protocol remain in use.

Experimental fresh-worker archive and small native STEP-fragment tests now pass.
Earlier bounded Node probes failed the throughput target. The controlled browser
comparison meets the single-run 512 checkpoint. The first two-worker 4000-part probe
timed out; the later three-worker probe completed within 120 seconds under separately
approved experimental memory limits. See the plan's evidence. These helpers live only in
scripts/test support. No snapshot
retention, temporary browser storage or fragment writer is connected to the editor.

The user approved a controlled CPU/parallelism investigation. Test-only two/three-worker
probe uses independent native instances, shared compiled code and fixed aggregate
memory reservations. This is not a production worker-pool decision: the approved
retention route still requires browser memory/overlap and throughput qualification.
The three-worker experiment allows 768 MiB estimated / 1 GiB sampled aggregate
process memory. Its 4000-part run approached that measured cap, so production
limits are not increased by this result.
The subsequent retained-design probe exceeded the 1 GiB cap while generating a
replacement with 4000 previous parts and independent CPU preview buffers retained.
This lower-bound fixture has no renderer/GPU allocations. A fixed three-worker
production policy remains blocked; see the plan's retention-gate evidence.
An approved follow-up used three workers initially and two for replacement. Both
4000-part jobs completed while retaining the previous design, but the replacement
took 113.5 s and reached about 996 MiB sampled aggregate memory. This single
synthetic result does not establish repeatability or room for renderer/export
allocations; the application worker policy remains unchanged.
The final four-worker retention experiment exceeded its separately approved
1.2 GB sampled cap during replacement. Worker-count investigation is closed;
the three-then-two policy remains the candidate for the existing integration
gates. No four-worker production pool is enabled.

The user subsequently approved a **2 GB (2,000,000,000-byte)** v2 memory cap. The
real 512-part job passed once at 19.4 s / 1.20 GB after batch-owned glyph reuse.
After native relief and clearance optimization, the maximum-dimension triangular
fixture completed once in 92.2 s / 1.13 GB. See the
[current qualification checkpoint](../investigations/layout-timing.md#native-timing-optimization--initial-large-job-passes).
The later large request timed out before rendering at 1920 completed parts.
The user subsequently accepted this timing limitation and approved continuation
with measured-capacity reporting. The 4000-part count is a hard ceiling, not a
throughput promise. Timeout must preserve the accepted design and its export source.
Headless geometry keeps full native face topology through inset/loft, converts
surface UV contours into assembly XY, and validates meshes from the final engraved
solid. Mesh refinement has four bounded attempts below the maximum chord tolerance
to satisfy native/mesh volume agreement on nonplanar ruled sides. Convex polygon
half-planes reject impossible glyph placements before native cutter work and can
certify containment with a two-CAD-tolerance clearance margin. Other placements
require native containment and boundary distance. Straight-edge
bases use one three-section ruled loft. Their base/top convex envelopes can prove
solid separation; curved or unproven pairs require native distance checks. Small
all-family checks and one large initial run do not establish accepted/candidate/UI overlap.
The user-approved measured-capacity continuation permits editor integration after
the remaining geometry/export correctness and fixture-review checks.

The implementation must reconcile the owning specs and validate the proposed
curved, nonconvex and large-tier fixtures before this section becomes an accepted
implementation description. No dependency or kernel upgrade is planned.
