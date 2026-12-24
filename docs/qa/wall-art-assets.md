# Local asset qualification

2026-12-24 · Windows, Node 26.12.1 · working tree over ae16d12, including Phase 08. [Tasks](../tasks/wall-art-assets.md) · [Guide](../guides/local-assets.md).

## WA-ASSET AC-1–9

Final Windows `CI=true npm.cmd run check:awake` passed 244 Node and 112 browser tests (`artifacts/assets-final.log`). An earlier production build sent a worker message on a colour-only change (`artifacts/assets-gate.log`). After separating colour from the geometry key and retaining samples, the unchanged zero-message assertion passed in production and development.

- `node --test tests/wall-art-assets.test.mjs`: 12 passed. Includes 256/257 rings, 2,500/2,501 vertices, unsafe siblings, transforms, winding and nested islands, native inset and solid volume with a central void, unsafe taper rejection, decoder corruption, premultiplied sampling, crop, offline resize, complete small link, oversized link refusal, backup, gallery and digest mismatch.
- `node --test --test-name-pattern="production image" tests/wall-art-v3-runtime.test.mjs`: four curved parts at 8× crop passed the native STEP and independent mesh checks.
- Development Chromium at 320 px: upgrade, SVG preview/cancel, PNG crop, failed replacement, saved image and removal passed (`artifacts/assets-browser2.log`). Headed production Chromium at real 200% zoom: SVG cancel and PNG numeric crop; document and client widths both 626 CSS px (`artifacts/assets-zoom.png`).

- `artifacts/assets-deadline.log`: development Chromium passed in 27.9 s. Two held jobs verified worker termination on cancel and at the 10 s deadline. The same test recovered, changed to dark mode, accepted an outline and image together, toggled image colour twice with zero worker messages and compared the kit project with the saved design.

## Normalization measurements

`node scripts/profile-assets.mjs` and `opaque` runs, five cold and twenty warm per fixture. Maximum elapsed and process peak RSS increase from baseline, not a browser heap guarantee:

| Fixture | ms | bytes |
|---|---:|---:|
| 2 MiB padded SVG | 20 | 8,744,960 |
| 8 MiB transparent 4096² PNG | 5,002 | 106,655,744 |
| 8 MiB opaque 4096² PNG | 6,331 | 119,758,848 |
| 1024² JPEG | 903 | 102,928,384 |

The original full PNG buffer exceeded 128 MiB. Row accumulation replaced it. A 4096² JPEG reached 216,985,600 bytes before decoder rejection. Block admission now rejects that fixture before decode (25 runs, at most 76 ms and 4,182,016 bytes). Logs: `artifacts/assets-profile2.log`, `assets-opaque.log`, `assets-reject.log`. A padded file is not worst-case SVG topology. These samples do not qualify every compressed file of the same size.

Manual touch, assistive technology and physical printing have not been tested.
