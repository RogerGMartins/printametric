# Prepare decorative wall art

1. In Design, wait for the model to finish. Resolve errors and acknowledge any excluded fragments. Open **Workspace settings → Print layout and assembly**.
2. Check bed dimensions, height, margins, spacing and keepouts against the printer. Generic sizes are starting points. Confirm the limits and select **Check fit**. After a frame bed change, wait for regeneration and repeat the check.
3. In **Print layout** or **Assembly**, choose a part by number. The diagrams show the plate envelope and the matching assembly outline. Bed coordinates start at the front left. The assembly faces you with +Y up.
4. Choose the model format, PDF and editable project as needed. Deselect the evaluation frame to prepare decorative parts only. Select **Prepare kit**, then **Save zip**. For a separate document, use the print sheet or tiled map action, then save that PDF. If the map is too large, prepare the print sheet separately.
5. Check units, supports, orientation and spacing in a slicer before printing. Disable automatic arrangement to inspect the supplied placement. Print maps at actual size. Measure the 100 mm line before aligning crosses. PDFs are untagged; use the Assembly selector for keyboard lookup.

**Change printer** invalidates fit. Stop preparation or stop ZIP to cancel the active stage. Retry uses the captured revision. Check the revision label before saving older results. [Verification limits](../qa/wall-art-print-kit.md).
## Materials and named printers

In **Colours**, upgrade a schema 7 design to schema 8 to save material choices.
Select Standard PLA or Matte PLA for a band or the frame. The colours are
approximate. Enter a hex colour to use Custom. Choose the actual filament in
your slicer. Saved colours remain available without the catalogue.

In **Print layout and assembly**, choose the exact 0.4 mm nozzle profile or
enter Custom limits. Check the margins, build height and excluded areas before
confirming. Use **Change printer** to cancel preparation, select a different
printer and check fit again. Download portable files and import them manually.

For **OrcaSlicer 2.3.2-dev on Windows**, select **A1** with a 0.4 mm nozzle.
Check fit for one or two artwork plates. Review the band colours and confirm
the mapping to Bambu PLA Basic. Select **Prepare OrcaSlicer project**, then
**Save OrcaSlicer project**. Open the downloaded 3MF as a project. Check both
the printer and filament presets, placement and supports before slicing.
Use portable output for other profiles or larger jobs. Direct launch is unavailable.
See the [support matrix](../qa/wall-art-integrations.md#support-matrix).
