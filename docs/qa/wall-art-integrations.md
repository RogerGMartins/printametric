# WA-INTEGRATE — qualification on dd4653e + working tree

2026-12-24, Windows. Resolved each named `Bambu Lab <model> 0.4 nozzle.json`
through `inherits` in [manufacturer machine data](https://github.com/bambulab/BambuStudio/tree/9d78c04efd9d0bb9354c1b7ee547a291c5d9f50e/resources/profiles/BBL/machine).
Only dimensional facts and descriptive identifiers used. No profile files redistributed.

| Profile | Printable XYZ mm | Restriction |
| --- | --- | --- |
| A1 mini | 180 × 180 × 180 | none listed |
| A1 | 256 × 256 × 256 | none listed |
| P1P, P1S, X1, X1 Carbon, X1E (each checked) | 256 × 256 × 250 | front left 18 × 28 |
| H2S | 340 × 320 × 340 | none listed |
| H2D | 350 × 320 × 325 | X reach 0–325 and 25–350; restrict to overlap |

Printametric adds 5 mm edge margins and permits quarter turns for simultaneous
printing. These are placement rules, not vendor guarantees. No physical trials.
Catalogue names and RGB values are original project data under the repository license.

Local OrcaSlicer `--arrange 0 --export-3mf` on the phase 08 four-part plate
produced `artifacts/i-reference.3mf` (97,646 bytes). Its BambuStudio-2.3.2-dev
metadata does not establish the executable version. Windows registers the
`orcaslicer` URL scheme; registration alone does not verify local byte transfer.

## Support matrix

- **Catalogue and portable files:** `tests/wall-art-integrations.test.mjs` checks
  55 band and 55 frame round trips, unavailable versions and geometry identity.
  The development browser test selected all 110 by keyboard at 320 px with a
  worker-message sentinel. Undo after a custom hex edit and Reset Shape both
  retained Bark on band 1 and the frame (`artifacts/i-reset.log`). A missing
  catalogue survived link and backup replay. Injected slicer keys were rejected.
  At real 200% zoom, headed Chromium accepted Matte
  Bark for the frame. Document and client widths were both 626 CSS px.
- **Printer fit:** all nine profiles passed build-height and override cases.
  A1 to P1S reset confirmation. The development kit test also changed printers
  during held PDF preparation, verified cancellation and focus, then prepared
  portable STEP, STL and standard 3MF (`artifacts/i-change.log`).
- **Orca project download:** installed `OrcaSlicer.dll` contains the build string
  `OrcaSlicer 2.3.2-dev` (SHA-256 `4B05DA998F09B0C40D672EAAD89B3A3399DE1D0B955430F1F91452563DDAB2BE`).
  `Metadata/project_settings.config` also reports `2.3.2-dev`, one filament
  colour and no printer or filament preset IDs. `model_settings.config` has one
  plate and extruder 1 for all four objects in the initial CLI export. See the
  separate GUI check below for the supported A1 0.4 mm project.
- **Desktop blocked:** no verified browser-local file transfer to that build.
  No protocol invocation, upload or hosted service. Download remains available.

## Local reference search

None of the nine bundled 3MF files contained multiple plates. The single and
dual pressure-advance examples contain A1 and H2D preset IDs and four and eight
extruder indices respectively, but only one plate each. No vendor files copied.

The installed CLI exited with `0xC0000005` without writing the two-plate
reference (`--load-assemble-list artifacts/i-plates.json --export-3mf artifacts/i-plates.3mf`,
one Phase 08 STL per plate, filament indices 1 and 2). This does not establish
the cause. The GUI opened a locally authored two-plate reference with known
positions and separate filament slots (`artifacts/i-ref-tree.png`).

### Actual project import

Opened the browser test download `artifacts/i-final/*/project.3mf` in that
Windows GUI. The initial writer left the second preset name blank. Including
diameter, vendor and filament ID for each slot corrected it. Both PLA Basic
slots and A1 0.4 mm are visible in `artifacts/i-final-material.png`.
`artifacts/i-final-tree.png` shows parts 1 and 3 on plate 1, filament 1;
parts 2 and 4 on plate 2, filament 2. No unassigned parts. The slicer displays
a custom preset warning; the fixture contains no G-code. No slicing or printing.
Package tests check millimetres, object identifiers, second-bed X offset
307.2 mm, distinct slots with equal RGB, missing objects and count limits.
Independent XML check: expand the actual download and measure XY vertex ranges
in `3D/3dmodel.model`. All four meshes span 47.5 × 47.5 mm. Build transforms
are translations only, Z = 0. Each pair differs by 307.2 mm in X between beds.
No independent dimensional measurement in the GUI. Other builds, frames,
other profiles and more than two plates or occupied bands are outside this check.

The [upstream v2.3.2 importer](https://github.com/OrcaSlicer/OrcaSlicer/blob/v2.3.2/src/slic3r/GUI/Plater.cpp)
has an HTTP download path. This does not prove that the installed development
build can receive browser-local bytes. No transfer attempted.

## Local verification

2026-12-25, AC-5: a regression test supplied two parts at the same position on one plate. The writer accepted this before the fix. It now repeats the bounded fit using the accepted envelopes and printer settings, and rejects mismatches before serialization. All four integration Node tests passed. Windows `CI=true npm.cmd run check:awake` passed 251 Node and 122 browser tests (`artifacts/orca-fit-gate.log`).

The first run used a production bundle built before the Reset Shape and printer
focus fixes. Both production tests failed (`artifacts/integrations-gate.log`).
After rebuilding, both passed (`artifacts/i-production.log`). The complete
Windows `CI=true npm.cmd run check:awake` rerun passed 246 Node tests and 114
browser tests across both builds (`artifacts/integrations-final.log`). This
checks portable output only and predates the vendor writer.

With the OrcaSlicer writer included, `CI=true npm.cmd run check:awake` passed
on Windows: 247 Node and 116 browser tests, including the keyboard project
download and stale mapping check in both builds (`artifacts/orca-gate.log`).
This local run does not exercise direct desktop invocation.

AC-8: mutate each leaf in the fit and output fixtures, including nested bed,
bindings, frame, document options and locale. Mapping, acknowledgement and
adapter changes invalidate the project independently of the portable files.
Four focused tests and app type checking passed. The final Windows awake run
passed 248 Node and 116 browser tests (`artifacts/orca-identity.log`).
