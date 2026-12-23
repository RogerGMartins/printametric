# Wall art 04 — Movement, revision 1

[Spec](../specs/wall-art-movement.md) · [Tasks](../tasks/wall-art-movement.md)

2026-12-23: A–E approved, F and remaining product choices delegated. Technical
plan revision 1 approved by the user on 2026-12-23. Implement WA-MOVE-ST-1–3 under C1–C4.

## Saved data and deterministic fields

Extend the format-1 envelope with exact pair 4/4. Validate a v3 parameter
projection plus the spec's point array, global fields and movementSeed. Reject
unknown keys, malformed inactive fields, duplicate IDs and excessive work at
each boundary. Keep the 1 MiB input cap. Use a single upgrade preview for
old files. Preserve source selection, bytes and exports on failure or cancel.
For zero movement use the v3 construction with v4 cell IDs. Compare geometry
by cell key. Layout and surface streams must keep their v3 inputs.

Evaluate at the certified footprint anchor in assembly XY. Sum components in
ASCII ID order with compensated addition. Use the existing keyed random method
with a separate `movement-v4` domain, movementSeed and cell key for jitter.
Intersect the final ray with the native boundary; take the first positive exit.
Reject uncertain exits. Compute ring contribution at the anchor before relief
construction. Determine the minimum permitted scale from certified native span.

Fixtures: anchor 10 mm right of center, core radius 20 mm, unit strength/lean,
no jitter. Swirl opening −1/−0.85/0/+1 gives (1,0)/(.85,.15)/(0,1)/(−1,0).
Magnet points left. Whole-panel 0° flow points right. Equal opposing fields cancel.
Check a 10 mm relief and 10 mm requested reach at 30°: effective reach 5.7735 mm
approximately. Compare plan arrows with accepted geometry, including reversed
signs, eight competing fields, calm ring peak and limited tips.

## Native construction and acceptance

Extend worker-only planar and curved builders. Translate the complete top by
effective XY displacement. Add `t × displacement` to existing flank sections
at normalized loft parameter t, zero at the relief root and one at the cap.
Use the same parameterization on shared edges, including subdivided patches;
represent the linear term in the native polynomial basis, accounting for rational
weights. Preserve Z, the plinth and underside numbering. Certify nonfolding and
minimum thickness, validate the sewn solid and canonical mesh. Reject uncertain
results. Prove this on stepped, tilted and curved fixtures before UI integration.

Use conservative assembly bounds of moved solids for a sweep along X. Check Y/Z
overlap with clearance margin before bounded native pair checks. Never rely on
base separation alone. Reject overlap, containment, uncertain distance or failure
to certify 0.8 mm plus 0.01 mm allowance. Identify both parts. Charge candidate
pairs and native work before execution, stream pairs and stop at C4 limits.

Store requested/effective XY, angle and top ratio plus limiting reasons in each
accepted part. Derive counts and plan arrows from this result. Pin the same
solid archives and meshes for STEP, STL and 3MF and include adjustments in
manifest data. Keep 120 s, 2,000,000,000 bytes and the 4,000-part ceiling.
Measure the 100-part starter again with eight points.

## Editor and verification

Extend the existing Gridline Plan SVG and settings drawer. Keep lookup and
point selection distinct. Convert pointer coordinates through the inverse view
transform with Y inversion. Show draft handles over accepted contours. Submit
one validated edit on release. Use one action path for keyboard, numeric and
pointer edits. Restore the prior state on cancellation or failed generation.
Undo restores the last whole accepted action, including resize and selection.

Run focused tests per task, then the documented Windows console `check:awake`
gate. Record production timing, memory, cancellation, independent reimports,
slicer evidence and visual review at 320 px, desktop, zoom and both themes.
Separate untested touch, assistive technology and physical support claims.
