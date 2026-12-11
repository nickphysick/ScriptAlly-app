# Retired by Manuscript v30 (11 Dec 2026)

Manuscript v30 (design-refs/materials-four-tabs-v1, BRIEF-1) makes `/manuscripts` one page with two views under a navy
header without a drawing and a switch: The book (`/manuscripts`) and Versions (`/manuscripts/versions`). Manuscripts
v29's desk (The pitch, Details, Your manuscripts) is deleted with its frames; on Versions, v14's h1, subheading,
"My versions", the hawk and the in-list notice are gone, and Version performance and Batch tracking are hidden
(`SHOW_VERSION_PERFORMANCE`, `SHOW_BATCH_TRACKING`). The locks below lost their subject. They are skipped by name in
their files, not deleted, so the record stays readable. New checks: `tests/e2e/manuscriptV30.measure.ts` (MS30 M1–M8),
`src/components/manuscripts/v30/msv30.test.tsx`, `src/lib/manuscriptV30.test.ts`.

| Lock | What it asserted | Now |
|---|---|---|
| MSV29 L1 | the header's box equals the line before v29 | MS30 M1 (identical on both views, no remount on switching) · M2 (top and left = Materials overview's) |
| MSV29 L2 | one filled button, the desk's buttons outline | msv29.test A1 (one header button) · msv30.test P3 (The book's buttons) |
| MSV29 L3 | the desk's columns and widths, 200% zoom | MS30 M3 (the cards end level; stacked at 1100) · msv30.test P3i |
| MSV29 L4 | the desk's targets and the ledger rows | none (the ledger rows are gone; The book's details are not controls) |
| MSV29 L5 | Copy on the three pitch rows | msv30.test P3b, P3c (Copy on the logline and the pitch) |
| MSV29 L6 | each pitch row's Edit or Add opens the drawer on its field | msv30.test P3b, P3c, P3g · MS30 M6 (the drawer from the Versions view) |
| MSV29 L7 | the synopsis clamps at 90 words | none (the pitch synopsis is not drawn) |
| MSV29 L8 | the band's sub-line and the queries foot by state | msv30.test P3d, P3h (the navy queries cell) |
| MSV29 L9 | save and Undo from the desk | msv29.test F1, F2 (the drawer and Undo, unchanged) |
| MSV29 L10 | keyboard order through the desk | none |
| MSV29 S | screenshots of the desk | MS30's shots (reports/manuscript-v30/shots) |
| VV14 screens | Version performance and Batch tracking screens | none (both hidden) |
| VV14-1 | one-line subheading, margins, no hawk below 1100 | MS30 M1, M4 (no subheading, no hawk) |
| VV14-2 | the last button clear of the hawk | none (no hawk) |
| VV14-4 | the figures, including Batch tracking's | none for Batch tracking (hidden); the open version's figures stand in VV15-c |
| VV15 screens | the timeline's screens | none (Batch tracking hidden) |
| VV15-b | timeline lanes, no stacks overlap | none (hidden) |
| VV15-d | a batch opens from the timeline | none (hidden) |
| materialsHeading · versions | Versions' h1, subheading, "My versions" on the Materials standard | MS30 (Versions is not a Materials page heading now) |
| comps782 · versions | the same readings for CP78.2 | MS30 |

Re-pointed, not retired: MSV27, MSV28 and MSV281 wait for `[data-ms30="book"]` instead of the desk; wsHeaders'
manuscripts entry reads the switch as its first section (30 under the header) and no longer compares the title's left
with the Query Centre's (no drawing: the title is at 48px).
