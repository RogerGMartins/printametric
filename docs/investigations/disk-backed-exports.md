# Disk-backed exports

Historical checkpoint only. Use [current contracts](../README.md) for implementation.

### Disk-backed export feasibility

`node scripts/qualify-disk-exports.mjs` builds the isolated R3 fixture and checks
native STEP / streamed 3MF downloads, file-lock cleanup, quota denial, cancellation,
and cross-tab ownership in Chromium and Firefox. It also downloads a 256 MiB byte
fixture and verifies its hash without loading the entire file into Node memory.
The byte fixture tests storage/download behavior, not full-tier geometry exports.

The script creates disposable persistent browser profiles under ignored artifacts;
private contexts are unsuitable for proving disk-backed storage. Build and native
fixture preparation run in child processes which exit before memory measurement.
Bounded native fragments are fetched directly by the worker, rather than expanded
into arrays of numbers in the browser automation protocol. Chromium sampling uses
the same 1 GiB experimental cap as the three/two-worker candidate. Firefox file
correctness is checked separately; its native peak is not measured by this sampler.
`EXPORT_ENGINE=chromium` or `firefox` selects one engine. `EXPORT_BYTES` changes the
byte fixture (up to 1 GiB). `EXPORT_STEP_REPEAT` repeats the two native fixtures up
to 2000 times to probe bounded STEP assembly; repeated geometry is not a complete
4000-part export qualification. Reports are in `artifacts/wall-art-layouts/disk-exports/`.

The experimental storage lease holds a cross-tab lock until explicit release after
download. Global reservations limit temporary output to 2 GiB across tabs. Failure
closes the native file handle before acknowledgment; cleanup retries only transient
termination-related file locks. A later explicit export can reclaim an abandoned
directory after its owning tab's lock disappears. The app still uses its v1 export
path. Portable regressions live in `tests/stream-three-mf.test.mjs` and the
development-only `tests/browser/export-storage.spec.ts`.
