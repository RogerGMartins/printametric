# Wall art 06 — Projects, recovery and sharing

Revision 1, approved 2026-12-23 through J8. [Specification](../specs/wall-art-projects.md) · [Tasks](../tasks/wall-art-projects.md).

## Scope and integration

Start from d91ba5e. Phase 05 provides the editor, accepted design, versioned palette and export path. Its [remaining qualification](../qa/wall-art-editor.md) stays separate. Cover WA-PROJECT-ST-1–5 including backup, sharing, autosave and the separate gallery. Keep all data local except reading the curated catalogue. No account service or new CAD generator.

The editor currently has separate movement and preset undo slots. Replace both with a single history at the accepted-revision boundary in `useWallArt.ts`. Keep `design-client.ts` responsible for generating candidates and retaining the last valid model. The shell parses routes; the tool owns project state. Do not persist worker snapshots, native exports, camera state or rejected input.

## Decisions for review

**A. Envelope and migration.** Adopt the [specified limits](../specs/wall-art-projects.md#data-and-limits) as hard limits. Use UTF-8 JSON with distinct project, backup and share format tags, each version 1. Store exact source design bytes alongside the validated model interpretation without serializing a second editable copy. Include the adapted baseline and supported printer preferences in the project. Validate all fields, sizes, nesting, seeds, assets and generation budgets before dispatch. Reject unsupported fields rather than dropping them. Use canonical accepted content including title, preferences, baseline and attribution for equality; exclude local timestamps, thumbnails and storage tokens.

| Input | Read policy |
|---|---|
| 1/1 | Existing 1 MiB file guard and original generator; preserve identification behavior |
| 2/2 | Existing layout validation and generator 2 |
| 3/3 | Existing surface validation and generator 3 |
| 4/4 | Existing movement validation and generator 4 |
| 5/4 | Existing palette validation and generator 4; retain all slots and seeds |
| Project v1 | Validate embedded design and baseline independently; file opens as new by default |
| Unknown pair, missing asset or newer envelope | Preserve original bytes and active state; explain incompatibility |

Plain designs get a fresh identity and compatible initial baseline. No automatic upgrade. Keep original bytes until explicit upgrade confirmation and successful generation. Apply existing file limits inside the 16 MiB project ceiling.

**B. Durable writes.** Use a tool-owned IndexedDB database with an injectable adapter for records, drafts and metadata. Keep theme storage unchanged. Prepare validation, generation and digests before writes. In one read/write transaction compare the expected unique write token, recheck counts and logical bytes, apply changes and update accounting. Assign a fresh token on every write, even when restoring identical content. Distinguish this token from content equality. Only transaction completion marks a save successful. Conflict offers confirmed reload, copy or cancel. Never auto-merge.

Use per-tab recovery keys with a fresh tab nonce, detect duplicated sessions before writing, and retain earlier drafts until a successful replacement. Debounce accepted revisions by 500 ms. Flush before explicit save or switching work. Do not discard edits if keeping a draft fails. Quarantine unreadable records in place with a raw download action. No automatic eviction of user projects. Offer file export on denial or quota failure.

**C. Gridline and history.** Add Projects as a labelled tool dialog. Keep one editor drawer. Provide a visible title, save status and recovery status. Show Return to open panel separately from saved records. Use keyboard-accessible list/grid controls, normalized search, explicit destructive confirmation and focus return. Preserve the active project until a staged open succeeds. On active deletion assign a fresh unsaved ID. Retain up to 20 session deletions within the byte budget.

Record one action per accepted gesture or atomic edit. Bound history at 100 actions or 64 MiB with visible eviction. Stage Undo, Redo and reset before moving the history cursor. Preserve native text Undo. Keep history per project. Save only valid dirty existing records on Projects navigation or deduplicated hidden/pagehide events when enabled. Saved Undo uses a separate guarded write; it restores the old stored content and leaves the editor dirty. Lifecycle writes are best effort.

**D. Portability and routes.** Preflight JSON batches of at most 20 records, 128 MiB source and 256 MiB decoded. Reject duplicate input IDs. Stage native validation sequentially within existing per-job budgets and release each candidate. Show counts and collision actions before import. Skip identical ID/content, copy differing content under a fresh ID, and abort if any expected record changes. Commit the complete batch once. Cancellation before commit leaves storage untouched.

Extend `src/app/navigation.ts` only for the exact Room and share forms in the [route contract](../specs/wall-art-projects.md#complete-fragment-sharing-and-route-proposal). Pass bounded opaque payloads to the tool. Reject mixed modes. Keep plain hashes unchanged. Save a recovery draft before replacing a successful share URL with `#design`; retain a retry path on failure. Preserve Room Back, focus and camera. Share no title, ID or printer preferences. Provide manual copy and file fallback without truncation or upload.

**E. Gallery.** Default to an empty same-origin catalogue. Require owner-cleared rights metadata, a complete validated design and bounded plain text. Hide empty navigation, isolate bad entries and keep local work available on fetch failure. Open an eligible card as a new unsaved document with attribution. Use test fixtures only until content approval.

## Exit

Run focused Node and real browser tests for each [task](../tasks/wall-art-projects.md), then Windows `npm.cmd run check:awake`. Verify reload, two tabs sharing one storage origin, injected interrupted transactions and rejected candidates against exact prior bytes. Document manual accessibility and lifecycle limits. No lost-design scenario may remain in the tested failure matrix.
