# P2 review

Historical checkpoint only. Use [current contracts](../README.md) for implementation.

### P2 native review package

```sh
node scripts/qualify-shape-surface-review.mjs
node scripts/check-shape-surface-review.mjs <review-directory>
node scripts/render-shape-surface-review.mjs <review-directory> <starter-1-directory> <starter-2.2-directory> <starter-4-directory>
node scripts/check-shape-surface-review.mjs <review-directory> --slicer
node scripts/profile-shape-surface-browser.mjs
node --test --test-concurrency=1 tests/wall-art-surface-review.test.mjs
npm run check:awake
```

The first command generates 42 fixed cases: 41 valid assemblies and one expected
bare-material rejection. Optional positional fixture IDs select a diagnostic subset;
a subset is not the complete review. Generate the three starters with
`qualify-shape-surface-starter.mjs` as documented above. The renderer writes an HTML
review sheet, matched front/side/isometric PNGs and independent browser 3MF checks.
Before `--slicer`, import each valid assembly's 3MF into OrcaSlicer and export separate
STLs to that same directory with `--arrange 0 --export-stls <directory>`. The checker
validates the actual `obj_*_Part-*.stl` outputs, not the slicer's exit code alone.

Fresh native workers keep each generated/read fixture under 120 seconds and a
sampled 2 GB process cap. Reports include actual native-construction constructor
counts and a conservative aggregate field-evaluation reservation; they are not
production scheduler counters. The browser profiler builds in a separate process,
serves strict port 6873, retains accepted native/canonical/renderer allocations during
replacement, and checks invalid input, cancellation and final-solid downloads.
It closes its browser and server on success or failure. Its Windows process sampler
includes Chromium working sets and controller RSS; samples are not an exact peak.

`shape-surface-error-ledger.mjs` separates analytic height, side-profile, contour,
amplified boundary and stored native tolerances. Exact-method native consistency is
checked, but a stored tolerance is not an independent global distance proof for
Boolean/trim operations. The report explicitly keeps `formalKernelErrorProof: false`.
The reviewed numerical contract must retain that distinction. The minified browser
fixture also reproduces class renaming: native shell checks use `instanceof Shell`,
not the constructor's display name.

Current files, measurements and the required decision are in the
[P2 package](surface-assembly.md#p2-review-package--ready-for-the-required-decision).
Generated files remain under ignored `artifacts/`; they are not CI prerequisites.
