# Retired by Versions v7 (2 Dec 2026)

Versions v7 rebuilt `/manuscripts/versions` as a family tree (design-refs/versions-v7). The v6 surfaces below are
deleted, so the locks that asserted them are retired by name. The replacements are `tests/e2e/versionsV7.measure.ts`
(VV7-1 … VV7-14, plus H1 and H2 re-pointed) over `tests/e2e/vv7Emu.mjs`, and the re-pointed
`src/components/versions/versionsPageSmoke.test.tsx` and `firstSave.test.tsx`.

## Components deleted

- `src/components/versions/v6/V6List.tsx` — the list of versions and its sort ("Newest first" / "Most requests first")
- `src/components/versions/v6/V6Compare.tsx` — "Compare your versions": the three tiles and the funnel cards
- `src/components/versions/v6/V6Open.tsx` — v6's open version card (replaced by `v7/V7Open.tsx`)
- `src/components/versions/v6/V6Parts.tsx` — `MapBlock` (the header's Version map), `V6Frame`, `V6Notice`, `V6Founding`
  (copied unchanged as `v7/V7Parts.tsx` `V7Founding`)
- `src/components/versions/v6/versionsV6.css`
- `src/components/versions/V2Tree.tsx` — the map dialog's tree (no other importer; `lib/versionsV2` `treeModel` stays)
- from `V2Overlays.tsx`: `VersionForm` (→ `v7/V7Journeys.tsx` `NewVersionPanel` and the open sheet's pencils),
  `Picker` / `PickRow` (→ `PickThemPanel`), `Lineage`, `outcomeLine`, and `ModalShell`'s map variant
- from `lib/versionsV6.ts`: `compareOrder`, `leaderFor`, `toRank`, `MEASURES`, `MEASURE_LEAGUE`, `isRanked`,
  `listOrder`, `stageBandOf` and their unit tests. `funnelGeometry`, `factsCounts`, `ofSent` stay (v7 draws them).

## Locks retired (tests/e2e/versionsV6.measure.ts, VV6; the spec and tests/e2e/vv6Emu.mjs are deleted)

| Lock | What it asserted | Now |
|---|---|---|
| H1 | the navy header's geometry = the Query Centre's | **re-pointed**: VV7 H1 |
| H2 | the slim bar past the header, naming the in-use version | **re-pointed**: VV7 H2 |
| H3 | the Version map dialog and its tree | retired (no map; the tree is on the page) → VV7-1, VV7-6 |
| L1 | list rows = live versions; opens on the in-use one | retired (no list) → VV7-1 (one card per live version), VV7-6 (opens on the in-use path) |
| L2 | "Use for new queries" write and exact Undo | retired with the list; Undo exactness → VV7-12, VV7-13 |
| O1 | the open card's cells and four counts | retired (v6's card) → VV7-7 reads the tree's funnels; the open sheet is not re-measured in this pack |
| O2 | the funnel's three pieces in proportion | → VV7-7 (one scale across the cards, in proportion) |
| O3 | each query row's stage band | retired (`stageBandOf` deleted; rows carry the app's StagePill) |
| C1 | each tile names the first card under its measure | retired (no comparison) |
| C2 | the comparison's funnels on one y and Same scale | retired (no comparison) → VV7-7 for the shared scale |
| C3 | the "to rank" squares and the not-yet panel | retired (no ranking on the page) |
| S1 | header → band → notice 16, desk and comparison gaps | retired (v6's sections); header → band is the shared header's 16, read by `wsHeaders.measure.ts` (re-pointed) |
| X1 | no horizontal overflow; no clipped card shadow | → VV7-8 (no page overflow; the tree box scrolls only under 216) |

## Re-pointed elsewhere

- `tests/e2e/wsHeaders.measure.ts` — versions entry: title `"{n} versions"`, first block founding / notice / tree,
  day one `[data-vv7='day-one']`, ready `[data-vv7='tree']`.
- `src/lib/stageColours.test.ts` — the funnel's three stage bands are read in code by `v7/V7Parts.tsx`.
- `src/test/pageWidth.test.ts` — the page root is `.vv7` (`.wpg-scroll > .vv7` in `versionsV2.app.css`).
