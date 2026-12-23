# Generator 2

### Generator-2 layout implementation

New sessions use generator 2; versioned imports dispatch through `DesignClient`.
Generator 1 retains the worker path documented below. The approved layout plan
owns geometry contracts and the accepted capacity limitation.

```text
versioned drafts/import -> validate -> DesignClient
  v1 -> original worker -> original accepted CAD and mesh
  v2 -> compiled WASM -> disposable native batches -> provisional archives/meshes
                                                     -> clearance -> atomic acceptance
accepted revision -> explicit export -> bounded native STEP fragments / mesh stream
                                    -> temporary browser File -> download -> release
```

`layout-coordinator.ts` owns the 120-second job, aggregate budgets, stable numbering,
exclusion identity and three-initial/two-replacement worker policy. Each native
heap processes at most 32 items and reserves 333,333,333 bytes. Accepted archives,
canonical mesh arrays and renderer estimates remain reserved during replacement.
Cancellation retires candidate workers without discarding accepted export sources.
Only immutable compiled code and unchanged base contours are reused; native handles
never cross heaps. Imported files contain parameters, not private native snapshots.

`DesignClient` pins accepted revisions during export and queues the latest edit.
An explicit v1 upgrade first creates a separate preview; confirmation alone replaces
the accepted definition and original imported bytes. Failed imports and candidates
retain the previous valid design. Fragment acknowledgment is keyed to the exact
exclusion set and is checked again by the export worker.

`layout-export.ts` owns a temporary storage lease, a disk writer and at most one
native STEP batch. Shared writers stream STL/3MF or strictly remapped native STEP
fragments with bounded buffers. Cancellation closes workers before storage cleanup.
The downloaded File remains leased until explicit release; subsequent exports can
reclaim abandoned directories only after the owning tab's lock disappears. This
requires secure-context OPFS and quota; storage failure is visible, never a partial
download. No automatic project storage or background export is added.

The numbered plan consumes native contour paths and accepted IDs; its labels and
selection never alter printable geometry. The 3D preview and mesh exports consume
the same canonical arrays. Tool controls remain in the Gridline bottom drawer.
The following capacity-investigation sections preserve historical evidence; the
current route is the implementation described here.
