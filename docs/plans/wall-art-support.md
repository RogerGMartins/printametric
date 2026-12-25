# Phase 11 — Local help and languages

Revision 1 approved 2026-12-24, including decisions 1–3. [Specification](../specs/wall-art-support.md) · [Tasks](../tasks/wall-art-support.md)

## Recommended decisions

1. Keep this phase local. Explain how to open the downloaded OrcaSlicer file.
   Leave direct transfer, accounts, trials, uploads and service policy outside
   this revision. AC-5/6/8 require separate service approval.
2. Implement English and Italian across controls, errors, accessible names,
   help and generated documents. Prepare Italian copy for human review before
   release. Follow browser language initially; allow explicit choice and Retry.
3. Explain local storage and sharing using factual text. Keep the exact LICENSE.
   Flag deployment policy for owner review. Until an address is approved, show
   the specified unconfigured contact state. Let users review and copy only
   allowlisted diagnostic fields.

## Sequence and interfaces

Use the existing shell dialogs and Gridline controls. Link help to parameter
rules and inventory all sections in the spec. Keep help available with tips off.
Reuse project, point and room commands so aliases preserve selection and history.
Dismiss notices independently of errors, recovery bytes and session Undo.

Keep locale outside project data. Use typed message keys with explicit counts
and substitution values. Keep user content as text. Validate decimal drafts
before existing range checks: accept `12.5` in English and `12,5` in Italian;
reject mixed separators and grouping. Preserve draft text and require explicit
recommit after switching. Capture locale at document preparation. A switch
invalidates current document output without changing CAD, IDs or saved bytes.

## Exit

Run focused checks and the Windows awake gate. Record both builds, themes,
keyboard, forced colours, 320 px and real 200% zoom. Track physical touch,
screen reader, language and policy review separately. Report open evidence.
