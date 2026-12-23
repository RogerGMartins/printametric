# Initial capacity

Historical checkpoint only. Use [current contracts](../README.md) for implementation.

### Phase-02 native capacity investigation

Phase 02 is paused at its memory qualification gate; the editor still runs generator 1.
Pure v2 contract tests run with `node --test tests/wall-art-layouts.test.mjs` and are
included in `npm run check`. The optional early capacity probe is:

```sh
node scripts/qualify-wall-art-layouts.mjs
```

It defaults to a synthetic 512-part job and writes metadata to ignored
`artifacts/wall-art-layouts/`. Set `LAYOUT_PARTS` to 32 for a small native STEP smoke
check, or up to 4000 for the planned ceiling. A failed budget exits nonzero. The
current 512 run stops before completion; do not interpret it as supported capacity.
`LAYOUT_DIAGNOSTIC=release-parts` discards native parts after validation to isolate
retention behavior; that mode never qualifies exports and exits nonzero by design.
No model coordinates or complete user designs are logged. See the
[capacity checkpoint](../qa/wall-art-layouts.md#implementation-checkpoint--native-capacity-blocker)
for measurements, remaining work and the required plan review.

`node scripts/diagnose-wall-art-memory.mjs` isolates repeated versus fresh native
shapes in separate heaps. It records allocation pressure, not a proven leak owner.
For the four-digit archive/export probe, set `LAYOUT_PARTS=32`,
`LAYOUT_START_NUMBER=3969`, and `LAYOUT_NATIVE_ARCHIVE=1`, then run the capacity
script. It tests the installed native binary snapshot binding and reversible gzip
in the diagnostic worker only. The application still retains v1 live CAD handles;
it does not use native snapshots or temporary export storage. The
[capacity revision](../plans/wall-art-layouts.md#capacity-revision--approved)
is approved for feasibility work; editor integration remains gated by its results.

The approved revision's experimental checks are:

```sh
node --test tests/wall-art-capacity.test.mjs tests/step-fragments.test.mjs
node scripts/qualify-layout-batches.mjs
```

The batch probe defaults to 512 synthetic numbered parts in groups of 32. It
shares compiled code and compressed glyph templates, but starts a fresh native
heap for each batch and waits for worker termination. `LAYOUT_PARTS` selects
1–4000 parts, `LAYOUT_BATCH_SIZE` selects 1–32, and `LAYOUT_POCKET_MODE=profile`
selects the experimental perforated-layer construction instead of Boolean pockets.
Reports separate initialization, fixture preparation, construction, validation/mesh
and archival times. RSS includes the controller; it is not isolated browser-worker
memory. A completed small probe is not a supported tier. The current 512 timing
gate failed in earlier Node probes; the later controlled browser comparison passed
the single-run checkpoint. Neither result is a release qualification; see the plan.

Snapshot tests use fresh workers and check native curved topology, corruption
rejection and retained source bytes. STEP fragment tests check lexical edge cases
and independent native import with names, millimeter scale and nonzero placement.
These helpers stay outside the production bundle. No OPFS storage or streamed
export has been connected to the application.
