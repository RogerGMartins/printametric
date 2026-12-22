# Generator 3 production checks

## Phase-03 native investigation

The [investigations](../investigations/README.md) preserve historical evidence. The application now
dispatches generator 3 through typed production modules. Current integrated checks:

```sh
node --test --test-concurrency=1 tests/wall-art-v3-*.test.mjs tests/wall-art-runtime.test.mjs tests/wall-art-version-races.test.mjs
npm run test:browser -- --project=development tests/browser/wall-art-shape-surface.spec.ts
npm run check:awake
npm run build
node scripts/qualify-shape-surface-app.mjs
```

The final command serves the existing production build on strict port 6973. It
uses a disposable persistent Chromium profile for real application generation,
retained replacement, disk-backed exports, cancellation, complex failed candidates
and sampled aggregate memory. It records CPU/RAM/browser/Node, cold/warm times,
actual accepted bounds and both-theme screenshots. The retained T6 extension enables
genuine 200% zoom; its absence is recorded as unverified. It is a local Windows
qualification command, not a portable CI prerequisite. Reports and downloads use
timestamped `artifacts/wall-art-shape-surface/application-*` directories. Keep failed
reports; successful starters do not qualify arbitrary 512/4,000-part designs.

The [integrated qualification](../qa/wall-art-shape-surface.md#integrated-production-qualification--2026-11-10)
records the production starter, retained edits, failed complexity attempts and
independent checks of its 100-part STEP/STL/3MF downloads and slicer outputs.
Generator-3 part batches contain at most 16 parts to fit the existing native-memory
reservation; partition and clearance batches retain their 32-item upper bound.

Break in `generate-v3.ts` at top-mode dispatch, identification and final meshing.
`surface-work.ts` charges native requests and field evaluations before work;
`layout-coordinator.ts` reserves allowances across batches and retains accepted
buffers. `design-client.ts` binds direct upgrades to their source revision and
removes source provenance after confirmation. Percentage text conversion lives in
`definition-drafts.ts`; it preserves accepted floating-point values without an
extra multiply/divide rounding step. Inspect parameter names, revision IDs and
bounded counters instead of logging complete user designs.
