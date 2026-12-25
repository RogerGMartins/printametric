# MVP verification and self-hosted launch

[Roadmap](../mvp-roadmap.md) · [Plan](../plans/mvp-launch.md). Proposed revision 1.

An English-speaking first-time visitor must be able to prepare a print kit without developer help. Use the existing browser-local tool and downloads. Direct desktop transfer is unavailable. Keep mounting claims limited to CAD evaluation.

| ID | Release requirement | Evidence |
| --- | --- | --- |
| MVP-1 | Trace mandatory requirements to a release candidate. Preserve original design bytes on failure, all generator versions, 120 s and 2 GB limits. | Acceptance matrix, full local checks and both CI jobs on the candidate. Identify gaps by ID. |
| MVP-2 | Start with an empty profile, edit, save, reload, confirm printer limits, pack, export and read back the files. Recover from invalid dimensions and an oversized part. | Production keyboard and narrow-screen journeys, independent readers, slicer import, measured 100-part starter. No 4,000-part throughput claim. |
| MVP-3 | Make usage, local data handling, known limitations, license and notices accessible. | Owner visual and policy review, keyboard, zoom, physical touch and screen-reader evidence. Resolve required failures before release. |
| MVP-4 | Serve a complete build over HTTPS at the chosen origin. | Cold load, worker and WASM response checks, reload, project recovery on the same origin, download and rollback rehearsal. Missing assets must not return HTML as successful resources. |
| MVP-5 | Publish only the approved candidate and verify the public journey. | Record URL, revision, checks and previous release. Restore previous release on failure. |
