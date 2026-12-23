# Wall art 07 — Pocketed mounting frame

Revision 1 approved 2026-12-23. Base: `7ecdb7d`. [Spec](../specs/wall-art-frame.md) · [Tasks](../tasks/wall-art-frame.md).

## Decisions for approval

**A. Printed frame and retention.** Add an optional printed backing. Use the spec's numerical defaults and limits. Pockets locate plinths with 0.25 mm clearance per side. For evaluation, propose bonding the flat plinth to the seat ledge. Preserve the continuous 2 mm ledge; do not model adhesive thickness or count friction as retention. Reject plinth-free seating. No adhesive product, bond strength or service life is assumed.

**B. Tile restraint.** Evaluate bonding each tile's flat back to a common rigid carrier. The carrier restrains the seams; plain cuts only divide the print. The user supplies the carrier. Do not generate a board, fasteners or joints. Keep seams clear of bosses, holes and designated bond zones. The carrier and bond require physical qualification. This avoids relying on individual screws through the outer rim to hold interior tiles.

**C. Wall attachment.** Evaluate front-mounted screws through exposed rim seats and a matching carrier. Use the spec's explicit measured hardware fields. Store dimensions with the versioned custom profile. Null profile plus requested holes blocks acceptance. Provide the 3/3.4/6.4 mm, 90° countersink example as a labelled test fixture only. With holes explicitly off, allow CAD evaluation. No profile qualifies a wall substrate, anchor or load in this release.

**D. Qualification.** Deliver evaluation exports and a fit coupon. Block frame-inclusive print-ready kits. Do not accept a qualification flag from imported files. Physical work needs separate authorization. Test two adjacent pockets, rib, selected seat and split across a carrier sample. Record printer, material, layer settings, dimensions, insertion/removal, bond preparation, cure, seam alignment and failures. An independent mounting assessment must address carrier, fasteners, substrate and load before any installation claim.

## Implementation contract

1. Use schema 6/generator 5. Reuse the 5/4 decorative definition and IDs. Frame off is the default. Preserve 1/1 through 5/4, including original bytes until confirmed successful upgrade. Validate frame, hardware and [bed](../specs/wall-art-print-kit.md#arrangement-contract) even when inactive. Include them in project history, baselines, recovery, backup and shares. Use one effective bed; changing it invalidates tiles and their map together.
2. In the CAD worker consume accepted base contours. Extrude the plate below Z=0, offset pockets and cut the ribs above the seat. Apply rim, border and convex rounds to the exterior. Subtract only verified lightweight openings. Report solid exceptions by ID. Verify actual local thickness, connectivity and collisions with moved artwork. Only seating contact is intentional. Fixtures: 2.5 mm gap gives 2.0 mm ribs at 0.25 clearance; 1.2 mm plate needs 2.6 mm additional local thickness for the example seat.
3. Place requested holes evenly on the rim midline from the lowest Y then lowest X point, counterclockwise. Try offsets 0,+2,−2,+4,−4 mm and onward in hole order. Stop at one circuit or 2,048 total probes. Require full seat and edge clearance. Report conflicts rather than dropping holes.
4. Take the Phase 08 usable-bed subset: XY, Z, shared or individual margins, keepouts, allowed quarter turns and C4 allowance. Start at ceiling divisions of actual extents. Enumerate 0–2 added rows and columns by total additions then rows. For each, shift all internal cuts per axis by 0,+5%,−5% of the equal span, X outer loop. At most 81 grids, 256 tiles. Clip native solids, omit empty cells, reject disconnected results or protected-zone cuts. Check complete tile volume at centered positions in allowed rotation order, wall side down. First passing grid wins. Report bounded failure, never infer no possible packing. A 520 mm square on 246 mm usable starts at 3×3.
5. Keep separate assembly and print transforms, row-major IDs from top left, neighbors, top and wall markings or map-only reasons. Pin preview, weight, map, coupon and explicit native STEP and validated STL/3MF to the accepted revision. Preserve prior solids and bytes on failure. Defer multi-part packing and kit documents to Phase 08.
6. Add Frame to the existing drawer. Show actual dimensions, tile count, frame weight, appearance, visibility, frame-only mode, setup errors and qualification status. Keep keyboard correction and cancellation available. Validate at 320 px and real 200% zoom.

## Verification and delivery

Run [51383678042](https://github.com/RogerGMartins/printametric/actions/runs/51383678042): Ubuntu passed in 17m44s. Windows hit the 20-minute job limit. Propose 45 minutes for the whole CI job on both runners. Preserve all tests, individual deadlines, the 120-second and 2,000,000,000-byte application limits and other C4 ceilings.

Run focused tests, independent readers and slicer inspection, then `npm.cmd run check:awake`. Record cold/warm timings, bounded failures and manual limits. After local success, commit and push the feature branch. Require both remote jobs to pass before merging and pushing main. Check the resulting main run.
