# Use a local outline or image

Open **Design → Workspace settings → Local assets**. Preview the asset upgrade and confirm it. If you have an older design, complete the earlier upgrade shown by the editor first.

- Choose a closed, filled SVG (up to 2 MiB). Convert text and strokes to paths. Remove scripts, links and external references. Avoid touching or self-crossing loops. **Contain** preserves the occupied aspect. **Stretch** fills the panel.
- Choose a still 8-bit PNG or JPEG (up to 8 MiB). Start with a small sRGB image. Large images can exceed the decoder budget even if the file is small. Adjust crop centre, scale, fit, rotation and flips. Check the actual crop, which stops at the source edges.
- Select **Image relief**, **Image colours**, or both. Transparent pixels contribute zero height before inversion. The editor uses the nearest palette colour for each part. Check the regenerated model before export.

**Accept assets** submits the changes together. **Cancel import** discards the preview. To remove an accepted asset, use its remove button and accept again. If a hole cannot support a taper, try straight sides, flat tops and no movement. If the curved top crosses an image border, try Cover.

Save the complete design or project file to edit offline. It contains normalized curves and rings or the full 256 × 256 grid, including areas outside the crop. Share only data you intend to disclose. Large designs do not fit in a share link.
