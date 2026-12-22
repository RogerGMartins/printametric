# Layout geometry

Historical checkpoint only. Use [current contracts](../README.md) for implementation.

### Real layout geometry checkpoint

`node --test tests/wall-art-partitions.test.mjs tests/wall-art-identification.test.mjs`
checks the small native planar/solid/numbering fixtures. The tapered matrix uses a
fresh worker per outline/layout family, so one accumulating native test heap does
not stand in for the approved batch lifetime. `generate-v2.ts` is a headless part
builder; the application still dispatches generator 1.

`node scripts/profile-real-layout-browser.mjs` builds a separate fixture, serves it
on strict port 6773, and tests a real 512-part rectangle/square design with numbered
parts. It uses the fixed three-worker initial candidate, 32-item batches and the
user-approved literal 2 GB cap. Native heaps reserve one sixth of that cap each.
Reports use timestamped `real-<outline>-<layout>-<width>x<height>-*.json` names under
`artifacts/wall-art-layouts/`; earlier `real-512-*` evidence remains available.
The compiler exits before memory sampling. `LAYOUT_WIDTH`, `LAYOUT_HEIGHT`,
`LAYOUT_OUTLINE`, `LAYOUT_KIND`, `LAYOUT_TOP_RATIO` and `LAYOUT_RELIEF` select a real
fixture through the same parameter validation. The default 512-part job passed
once at 19.4 s / 1.20 GB. After geometry-preserving relief and clearance optimization,
the 2000×2000 triangular fixture at ratio 0.99 completed 3808 parts in 92.2 s / 1.13 GB.
`LAYOUT_REPLACEMENT=1` adds a two-worker height edit while retaining the previous
native snapshots and canonical meshes. It reuses immutable bases only when all
footprint parameters match. Each job keeps its own 120-second watchdog; reports
include both jobs and whether a failed replacement preserved the accepted result.
`LAYOUT_RENDER=1` includes the actual `WallArtPreview`, checks a nonblank canvas,
and retains its allocations during replacement. It includes render time in the
generation watchdog. Report names add `-render`; viewport captures use the same
timestamped name with a `.png` extension. The fixture waits for Three to
create its WebGL context before inspecting it, so it preserves the application's
framebuffer options. The application shell and exports are still absent. See the
[current capacity checkpoint](layout-timing.md#native-timing-optimization--initial-large-job-passes)
for measurements and remaining work. The 512-part rendered initial/replacement
probe passed once, but the subsequent large triangular request timed out during
initial generation at 1920 parts, before rendering. Timing repeatability remains
unqualified; earlier single-run passes do not qualify a tier.

The user accepted that timing limitation and approved continued implementation.
Keep the 120-second / 2 GB limits; report 512 as a completed measured case and 4000
as a hard ceiling, not a guaranteed throughput. The latest 512-part persistent
profile run took 16.9 s initially and 42.0 s for retained replacement.

Add `LAYOUT_EXPORTS=step,stl,3mf` to the real-layout probe for explicit disk-backed
downloads with accepted native buffers and the renderer retained. This uses a
disposable persistent Chromium profile, removed after completion. Native STEP
restores at most 32 parts per fresh heap; each selected export keeps its own
120-second watchdog. The 512-part export run completed STEP/STL/3MF in
76.4/0.7/1.1 seconds, with a combined sampled peak of 1.16 GB. Reports and downloads
share timestamped names. Independent browser mesh-reader allocations are included
in the sampled peak. This remains a qualification fixture, not application export.

`node --test tests/wall-art-layout-exports.test.mjs` checks small real exports for
all twenty outline/layout families, including native archive restoration and STEP
reimport through two CAD readers. It is included in `npm run check`.
`node scripts/render-layout-fixtures.mjs` creates the native-contour and original
glyph review sheet under `artifacts/wall-art-layouts/fixture-review.{html,png}`.
V2 streamed 3MF uses portable `Part-N` display names and preserves full stable IDs
in `partnumber`; some slicers copy display names directly into Windows filenames.
Check generated files, not only Orca's exit code, when testing STL re-export.
