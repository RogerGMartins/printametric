# Wall art 08 — Portable print kit

Revision 1 approved 2026-12-24, K1–K8. Base `ae16d12`. [Specification](../specs/wall-art-print-kit.md) · [Tasks](../tasks/wall-art-print-kit.md).

## Approved implementation decisions

Adopt the linked printer, arrangement, output, document and resource contracts. A maker confirms a bed in Design, reviews plates in Print layout and locates each part in Assembly. Preparing a ZIP or either PDF is explicit. Views share placement data and never start file writers.

1. Printer v1 uses the Phase 07 bed validator plus profile and spacing. Use one effective bed. For generator 5, apply bed changes through the accepted frame transaction. For earlier designs seed XY from valid project preferences and request correction otherwise. Keep preparation options session-local and record effective values in the manifest. Clear confirmation on limit changes. Preserve design and project versions.
2. Packer v1 runs off the UI thread. Group by colour slot, then sort by descending projected area, longest side and ascending stable ID. Use the first fitting plate. Enumerate usable origin and obstacle edges lazily in Y/X/rotation order. Use conservative full-solid bounds with C4 allowance, then check transformed geometry, bed, height and separation. Count each candidate including rejects. Stop at 20,000 per part, 2 million total or 200 plates. Return IDs and constraints on failure. Freeze asymmetric and tied placements in tests.
3. Phase 07 remains evaluation-only. Block selected unqualified frames before serialization. Allow explicit decorative-only output with omissions recorded and the complete editable source when selected. Exercise qualified-frame paths with isolated test fixtures only. Never trust an imported qualification flag.
4. Capture accepted geometry and native archives, materials, source project, density, profile, versions, placement, output choices, locale and warnings. Use immutable revision keys. Edits mark previous counts and downloads as previous. Cancel releases pins, workers, staged files and URLs. Retry uses the original snapshot. Separate preparation and ZIP cancellation.
5. Store assembly and bed transforms separately. Compose each once. Export one selected format per plate through the existing export paths. Keep named native STEP solids, validated STL meshes and separate standard 3MF objects. Manifest v1 records millimetres, identities, transforms, marks, omissions and SHA-256 payload digests. Exclude the manifest itself from its payload list. Reopen and check references before publishing.
6. Share a vector page model between HTML lookup and PDF. Verify writer licence, selectable text, font coverage, reading order and tagging before integration. Supply full accessible HTML and disclose PDF limitations. Preflight actual A4/Letter page counts. Offer the separate print sheet on overflow without rendering tiled pages. Preserve scale, +Y, map-only status, 100 mm check and monochrome keys.

## Release checks

Apply 256 MiB ZIP, 512 MiB expanded, 10,000 entries and 256 pages. Keep CAD limits separate. Measure preparation with 5 cold and 20 warm runs including serialization. Target warm p95 ≤30 s for 100 parts/10 plates/20 pages, 180 s deadline, 768 MiB combined worker/packaging peak and ≤200 ms cancel acknowledgement. Record failures as limits. Do not infer capacity from the part ceiling.

Run focused checks first, then Windows `npm.cmd run check:awake`. Require real files and independent readers, slicer checks and keyboard inspection. Record physical print and assistive technology evidence separately. Phase 10 owns vendor handoff.
