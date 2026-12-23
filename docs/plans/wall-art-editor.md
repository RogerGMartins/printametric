# Wall art 05 — Editor, colours and presets

Revision 1 approved through E7, 2026-12-23. Base `c42ddd7`. [Spec](../specs/wall-art-editor.md) · [Tasks](../tasks/wall-art-editor.md).
Approval covers the following proposals. Preset validity still requires native tests.

## Files and revisions

Use exact pair 5/4 for new files. Keep the stepped Wave and generator-4 parameters.
Add a validated colour record alongside parameters. Reject extra keys, malformed
slots, unsafe labels and unsupported pairs before CAD. Keep the 1 MiB limit.
Read 1/1 through 4/4 unchanged. Preview upgrades before confirmation. From 4/4
add only the default palette; older versions use the existing movement migration.

Keep the worker's geometry digest independent of colours. Return anchor, normalized
mean including ring even at zero amplitude, and volume per accepted part. Use the
validated mesh signed volume for the labelled solid estimate. Match by stable ID.
Keep material revision, selected slot and display settings separate. Reassign
colours from accepted samples immediately. On geometry success apply the latest
palette for that document; reject stale replies. Imports and preset replacements
commit model and palette together. Pin both revisions when export starts.

Use the spec's height and gradient rules. For random bands use unsigned FNV-1a
32 over UTF-8 `seed:partId:attempt`, starting at attempt 0. Reject values at or
above `floor(2^32/n)*n`, retry up to 16 attempts then report failure. Otherwise
use `1 + value % n`. Three-band vectors: `1:A:0` → 1568978395 → 2;
`1:B:0` → 547930890 → 1; `9999:A:0` → 1956209922 → 1.
Keep separate groups for identical RGB. Use only occupied groups in 3MF base
materials and a companion group manifest for STL. Keep STEP native. No file
serialization on colour edits. Verify reader behaviour before claiming support.

## Catalogue v1 proposals

Use the spec's titles, IDs and six aliases. Start each recipe from the 500 mm
factory design and default three bands. M uses the default palette. S uses
`#24364B #C56642 #EDE3CB`; F uses `#163D48 #43968E #F3CA75`.
For random palettes cycle the chosen triple to fill active slots; keep inactive
slots. Record the chosen seed and resulting values. For random designs choose
one of the 23 in table order by `(seed-1) mod 23`. Preserve the recipe seeds.

Values below override defaults. Points use `newInfluence`, IDs point-1 onward,
center (0,0), radius 130, fade 150, strength 2. Distances in mm, angles in degrees.
M and S use depth 10 unless specified. F uses depth 4, blend 0, top ratio .65,
density 1, curvature 1 unless specified. Freeze complete definitions in E2.

| ID | Overrides |
|---|---|
| M1 | Swirl, opening .25 |
| M2 | Swirls at (-100,0), (100,0), opening .5, -.5 respectively |
| M3 | Magnet, ratio .10 |
| M4 | Magnet, strength -2 |
| M5 | Magnets at (-100,0), (100,0), strengths 2, -2 |
| M6 | Swirl, calm ring on |
| M7 | Magnet, strength -3, radius 350, radial layout, pitch 100, ratio .65, curvature 1 (E2 inset and span correction) |
| M8 | Magnet, ratio .65, curvature 1, strength 1, lean .1 (higher lean failed native clearance) |
| S1 | Flow 0°, strength 1, ratio 1, curvature 1, depth 0 |
| S2 | Flow 45°, strength 3, ratio .2, curvature 1, depth 0 |
| S3 | Ratio .10, curvature 1 (E2 correction: generator 4 rejects .06 below its .10 minimum) |
| S4 | Ratio .72, curvature 1 |
| S5 | Factory Wave, depth 30 |
| S6 | Ratio .15, blend .5, depth 2, curvature 1 |
| S7 | Ratio .45, curvature 3 |
| F1 | Dunes, surface seed 27 |
| F2 | Wave, depth 2 |
| F3 | Ring, density 1 |
| F4 | Ridges, seed for surface 31, density 3, blend 1 |
| F5 | Wave, blend 1, random bands, colour seed 73 |
| F6 | Spiral, arms 3, blend 1 |
| F7 | Random, surface seed 43 |
| F8 | Dome, gradient 45° |

Test full native generation, identity, round trip and appearance for each before
exposing it. Reject unsafe recipes and review replacements. Never relax C1–C4.
Adapt dimensions through the movement resize rules. On failure offer Use preset
size explicitly. Store accepted adapted values as the reset baseline. Apply,
reset and random each restore document and baseline together on undo. New starts
an unsaved document after a loss warning. Durable history belongs to phase 06.

## Gridline and preview

Keep one overlay drawer. Use sibling native disclosures for groups and inline
advanced controls within each group. Keep errors outside with focus recovery.
Allow bed preferences but mark plate counts unavailable. No frame-only action
until a frame exists. Reuse the accepted meshes for all display modes. Fit actual
bounds. Use the spec's keyboard increments, lighting, wireframe and statistics.

Enter room view with one temporary history entry, saving camera, drawer and focus.
Back, Escape and Exit consume that entry once. Edit panel restores editing. Use
the dimensioned wall in the spec and reject out-of-wall placement. Keep preview
state out of files and exports. Context loss releases preview resources only.

## Exit

Follow the [task checks](../tasks/wall-art-editor.md) and all WA-EDIT stories.
Measure production cold and retained 100-part runs, cancellation, memory and
repeated view disposal. Keep 120 s, 2,000,000,000 bytes and 4,000 hard ceiling.
Record independent readers, slicer, visual review, touch and AT evidence separately.
