# Retired and rewritten with Comparable titles v57 (7 Dec)

The page at `/manuscripts/comps` was re-laid out in the Materials style (design-refs/comps-v57/): the plain Materials
header (`MaterialsPageHeader`), the explainer card, the solid blush notice for a sent letter with no comps recorded,
the library as cards (a ring, "Shares x of y", the verdict, the usage line), the comp in a slide-in panel (two tabs:
"The comp" and "Results"), the podium as three plain cards, and the Scout as one full-width banded card at the foot.
Match rules, grouping, sorting, the comp data, the cover upload and the storage rules did not change.

The new suite is `tests/e2e/comps57.measure.ts` (N1–N11) on v46's fixture `seedComps46.mjs`, mutations in
`comps57Mutate.mjs`, `CP57_PROVE=1` for red-first. Unit halves: `src/components/manuscripts/comps57/comps57.test.tsx`
(N4, N7, the podium, the header line and notice words). `compMatch.test.ts` and `compsLibrary46.test.ts` are unchanged.

## Deleted files

- `tests/e2e/comps46.measure.ts`, `comps46Mutate.mjs` (v46 L3–L10) and `tests/e2e/comps51.measure.ts`,
  `comps51Mutate.mjs` (v51 M1–M8). Kept: `comps46Lib.ts` and `seedComps46.mjs`, which the v57 suite reads.

## v46 locks

| Lock | What it held | Now |
| --- | --- | --- |
| L3 | the navy workspace header's words and size, placed against the Query Centre's | RETIRED: the navy header is gone (N3 asserts its absence); the plain header's edges are N1 |
| L4 | groups, headings, card order; each card's shares, verdict and foot; postmark on ranked cards; pill on current; Add details; the Recommended heading's link and its pop-up | KEPT in part as N11 (groups, headings, order; the pop-up's five checks, now opened from the panel). Shares are N4; postmark and Add details left the card (N3); the link moved to the panel |
| L5 | the pills folded on load; the key row solid navy, failures outlined | RETIRED: the card has no pills; the panel lists the items with marks |
| L6 | a toggle in the detail drawer saves at once and the score follows in the drawer, on the card and in the store | REWRITTEN as N5 (Voice, in the panel, both figures, the store, Esc and focus) |
| L7 | nothing clipped at 1680/1366/1100; the Scout beside the library or under it below 1160; equal-height cards | REWRITTEN as N9 (four widths, panel open and closed). The Scout column is gone |
| L8 | every target ≥ 24 × 24; the title's hit area covers the card; the Shares toggle above it | REWRITTEN as N10. The card is one button now (unit lock in comps57.test.tsx) |
| L9 | a 3 MB picture ends a JPEG thumbnail under 100 KB, 240 wide; shown on the card; Remove deletes the file | KEPT as N11 (upload, size, width, shown on the card in the icon's place). The remove-deletes-the-file half is not re-run: the remove path did not change and v46's report holds its reading |
| L10 | the quiet reminder line, oldest first, with Later | RETIRED with the line: the solid blush notice has no "Later" (designer call for Nick). The notice is N8 |

## v51 locks

| Lock | What it held | Now |
| --- | --- | --- |
| M1 | a card's cover 84 × 126, upright; the Scout's, podium's and drawer head's sizes | RETIRED: no covers on the page; a photo takes the icon's place (N4) |
| M2 | the typed jacket on a card without a cover (rendered half) | RETIRED on the page (N3: no jacket). The unit half stays in `comps51.test.tsx`: the add/edit drawer's preview still draws it |
| M3 | the share meter | RETIRED (unit, in Phase 2): the ring is N4 |
| M4 | the wash under the cover takes no clicks | RETIRED: no wash (N3) |
| M5 | "Add details" ≥ 24 high and opening the drawer on the genre field | RETIRED: "Add details" left the card. The panel's "Add it" opens the edit drawer |
| M6 | the Scout's pictures of buttons not focusable, not in the tree; "Tell me when it's ready" works | REWRITTEN as N7 (unit half in comps57.test.tsx) |
| M7 | nothing overflows; no clipped text | REWRITTEN as N9 |
| M8 | the Scout column pinned only when it fits | RETIRED: no column |
