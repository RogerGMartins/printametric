# Worker parallelism

Historical checkpoint only. Use [current contracts](../README.md) for implementation.

For the approved parallelism investigation, `LAYOUT_WORKERS=1` (default) or `2`
selects independent native heaps in `scripts/qualify-layout-batches.mjs`. Reports
include per-worker CPU and wall time, whole-process CPU time, aggregate memory
reservations and a geometry digest sorted by part number. Two-worker experiments
reserve 192 MiB per batch and retain the existing global limits. Run comparisons
sequentially; concurrent benchmark commands would distort the results.
`node scripts/profile-layout-browser.mjs` builds a separate test fixture into
`artifacts/`, serves it on strict port 6573 and runs headed Chromium comparisons in
1/2/2/1-worker order. Browser timer delay is a responsiveness diagnostic, not the
cancel-acknowledgment acceptance test. Native browser peak memory and real
accepted/candidate overlap still require qualification. These probes do not change
the application's single-worker policy.
For a single ceiling probe, run the browser script with `LAYOUT_PARTS=4000` and
`LAYOUT_WORKERS=2`; otherwise it compares 512 parts in 1/2/2/1 order. The existing
120-second watchdog still applies. The successful 512 comparison showed roughly
1.85× speedup with two workers and identical geometry; see the plan for measured
times and the remaining memory, overlap and full-tier qualification gaps.
The actual 4000-part browser probe still timed out after 704 parts and recorded a
long timer stall. Preserve that failed result when comparing future traces.

The user subsequently approved a three-worker experiment with 768 MiB estimated
memory and 1 GiB sampled whole-process memory, keeping the 120-second timeout.
`LAYOUT_WORKERS=3` selects that Node probe. For the browser comparison use
`LAYOUT_SEQUENCE=2,3,3,2`; filenames include the count and sequence so earlier
reports remain intact. The Windows browser sampler sums the dedicated Chromium
process working sets and controller RSS about once per second. Shared pages can
be counted twice; samples do not establish an exact transient peak. A measurement
failure or excess aborts the experiment. This does not revise application limits.
The browser profiler builds in a separate process, waits for its exit, then serves
the compiled fixture with a small static server. This releases compiler memory
before timing and memory sampling. New report names end in `-isolated.json`;
earlier compiler-inclusive failures remain available for comparison.
The controlled 512-part 2/3/3/2 comparison took 14.6–14.8 s with two workers and
11.5–11.7 s with three, with identical geometry. The subsequent three-worker
4000-part synthetic run completed in 84.6 s, but sampled memory reached 1017 MiB.
This is one generation result with little memory margin, not release qualification;
the real accepted/candidate/UI overlap and large exports remain unmeasured.

For the next retention gate, use `LAYOUT_OVERLAP=1 LAYOUT_SEQUENCE=3,3` with
`LAYOUT_PARTS=4000`. The first completed job remains in the fixture as native
snapshots and canonical meshes, plus independent position/index copies for a CPU
preview. The second job runs while those actual buffers remain live. Reports end
in `-isolated-overlap.json` and include accepted/candidate byte counts and last
reported progress if the memory watchdog closes the browser. This is a lower bound:
the renderer, GPU buffers, normals and application shell are still absent. The
sampler also takes a final measurement after acceptance to include newly retained
buffers. Any failed case stops the sequence; it does not discard the old design to
make the next job fit.
The full-tier retention sequence failed the memory gate: its initial 4000-part
design completed in 95.8 s, but the next job exceeded 1 GiB with last reported
progress of 1920 parts while the prior design remained retained. This failure
precedes renderer/GPU and export allocation. Keep the evidence and application
limits unchanged; a successful first generation does not qualify editing.

The subsequent `LAYOUT_PARTS=4000 LAYOUT_OVERLAP=1 LAYOUT_SEQUENCE=3,2` probe
passed once: initial generation took 83.1 s and retained-design replacement took
113.5 s. Sampled peaks were about 992 and 996 MiB. The replacement kept all prior
native snapshots, meshes and CPU preview copies. Its narrow time/memory margins
still require repeatability and export qualification; this does not enable a
production worker pool. Evidence ends in `4000-3-2-isolated-overlap.json`.

The final user-requested concurrency experiment used `LAYOUT_SEQUENCE=4,4` with
4000 parts and overlap. Four-worker sequences reserve 1 GiB estimated allocation
and enforce a literal 1.2 GB (1,200,000,000-byte) sampled cap. Initial generation
finished in 65.8 s, but replacement exceeded the cap at 1,204,072,448 bytes with
last reported progress of 3200 parts. Worker-count investigation is now closed;
three workers initially and two during replacement remain the demonstrated
candidate. Continue the existing geometry/export gates rather than another sweep.
