# Retired and rewritten with Comparable titles v46 (4 Dec)

The page at `/manuscripts/comps` was re-laid out (design-refs/comps-v46/): the shared navy header with no right-hand
block; a banner; the library card (search, show, group, sort; one quiet line for a sent letter whose comps were never
chosen; the cards in groups, each with what it shares with the manuscript and whether it is recommended) beside the
Scout's sticky "Coming soon" column; the podium below; the app footer. A card or a podium card opens the comp's detail
drawer. The match is `lib/compMatch.ts` (pure); the library's show, group and sort are `lib/compsLibrary46.ts`.

The new suite is `tests/e2e/comps46.measure.ts` (L3–L10) with the fixture `seedComps46.mjs`. Unit locks:
`src/lib/compMatch.test.ts` (L1, L2) and `src/lib/compsLibrary46.test.ts` (groups, sort, show, the form's details).

## Deleted files

- `tests/e2e/cp32.measure.ts`, `cp32Lib.ts`, `cp32Mutate.mjs`, `cp32Shots.measure.ts`, `seedComps32.mjs` — every case
  reads v32's shelf rows, open comp card, striped band or Comp-pendium, none of which render.
- `src/components/manuscripts/comps32/` (`CompsTop32`, `CompsBand32`, `CompsDesk32`, `CompsPodium32`, `CompsPendium32`,
  `marks32`, `comps32.css`): replaced by `comps46/`.
- From `lib/compsShelf.ts`, the helpers only v32's page read: `WHERE_ORDER`, `WHERE_LABEL`, `whereCounts`, `Stat`,
  `statOf`, `SHELF_SORTS`, `ShelfFilter`, `NO_FILTER`, `filtered`, `filterShelf`, `Notice`, `noticeOf`, `pendiumOrder`,
  `pendiumNote`, `queryStatusWord`, `ageWords`, and their unit cases in `compsShelf.test.ts` (CP30 S3, CX28 S5, CP32 B1,
  the two Comp-pendium cases of CP32 P).
