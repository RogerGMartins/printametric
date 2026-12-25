# Phase 10 — materials, printers and slicers

Revision 1, 2026-12-24. **User approved** I1–I8 and decisions 1–4.
[Specification](../specs/wall-art-integrations.md) · [Tasks](../tasks/wall-art-integrations.md)

## Proposed decisions

1. Author a Printametric catalogue v1: 30 Standard PLA and 25 Matte PLA entries.
   Label colours approximate. Record provenance. Leave density and filament keys
   null without evidence. Never infer a filament from RGB or an untrusted file.
2. Investigate Bambu Lab first for the nine profile classes in the spec. Use official
   machine documentation and versioned manufacturer profiles. Check permission,
   dimensions, excluded areas, rotations, margins, mode and nozzle variant for each.
   Record conflicts and missing evidence. Do not substitute nominal bed sizes.
3. Qualify the installed Windows OrcaSlicer build first. Record exact version,
   supported schema and mappings from a locally authored multi-plate reference
   project before writing the adapter. Recheck actual imports in that build.
4. Local downloads by default. Offer a desktop action only for a verified local
   mechanism with explicit consent. No hosted transfer. If the handler requires
   remote storage, keep download available and report the direct action blocked.

## Implementation boundaries

- Add exact design pair 8/6 for material metadata. Keep all prior pairs through
  7/6 and original bytes. Explicit 7/6 upgrade starts with eight null band bindings
  and one null frame binding. Each binding stores catalogue version, material ID,
  saved label, hex and nullable density. Validate against the palette and known
  records. Resolve vendor keys only from trusted data. Test undo, projects, links,
  backup, assets, presets and offline recovery. Keep project v1; named printer
  selection belongs to print preparation. No new generator or CAD work on selection.
- Keep the numeric printer path. Resolve an exact profile ID/version into phase 08
  fit inputs. Reject unsupported restrictions before packing. Changing the profile
  cancels preparation and clears fit, ready output and consent. Restore focus.
- Extend the captured kit identity with profile, material bindings and mappings,
  frame, target and adapter version, output options and locale. Compare the entire
  key on retry. Use the accepted layout and plate transforms once. Preserve the
  existing worker, memory, clearance and time limits. Never replace missing parts
  or silently assign generic filament. Keep portable formats independently usable.
- Permit one explicit handoff per reviewed snapshot. Report only what the browser
  can establish. No G-code, printer control, background transfer or service setup.

## Exit

Run focused checks then the Windows awake gate. Record source reviews, actual
target imports and desktop evidence separately from automated checks. Unknown
profiles, unverified imports or an unavailable handler leave those acceptance
criteria open. Return for review if a different target or scope is required.
