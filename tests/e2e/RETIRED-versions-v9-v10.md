# Versions v7–v10 locks retired or re-pointed by Versions v11 (6 Dec 2026)

Versions v11 (design-refs/versions-v11) replaced the page's rail, manuscript card, columns, "How your versions
connect" tree section, "When each version went out" timeline, v7 shelf and v9 day one with Query letters' layout: a
list on the left, the selected version open on the right, batches by month, Archived strips and a new day one. Every
lock that measured a removed surface is listed here with what happened to it. Locks not listed are unchanged.

`tests/e2e/versionsV10.measure.ts` is deleted (every lock in it measured a removed surface).

## Retired

| Lock | What it measured | v11 equivalent |
|---|---|---|
| H1, H2 (versionsV7) | the navy workspace header's edges, top and height | VV11-1 (Query letters' header edges) |
| VV7-1 | tree card positions | VV11-4 (the list as a tree: order and 30px indent) |
| VV7-2 | tree cards one height | — (no cards) |
| VV7-3 | no change text on a tree card | — |
| VV7-4 | "2 changes" / "Where you started" / In use on tree cards | VV11-7 (Where you started), VV11-5 (the pill) |
| VV7-5 | the tree link's hover popover | — (no links) |
| VV7-6 | the navy path in the tree | VV11-3 (selection) |
| VV7-8 | the tree box's sideways scroll | VV11-1 (no sideways page scroll) |
| VV7-10 | arrow keys around the tree | VV11-6 (arrow keys in the tablist) |
| VV7-11 | timeline rows and marks | VV11-10 (batches by month) |
| VV7-12 | Archive → Bring back → Undo | VV11-12 |
| VV8-1 | page order with columns, tree, timeline, shelf | VV11-2, and the smoke test's order |
| VV8-2 | three columns in view | VV11-1 |
| VV8-3 | five rows per column, tiles one height | — (no columns) |
| VV8-8 | a column's add / remove change | VV11-7 |
| VV8-9 | a column's sample counts | VV8-11 (re-pointed) reads the open version's samples |
| VV8-10 | a column's "{n} queries" and no Withdrawn row | VV11-8 (the figure), VV8-11 (the rows) |
| VV8-12 | column icon labels on hover / focus | — (the bar's icon buttons are Query letters' `.ql7-ia` with `data-tip`) |
| VV8-14 | tree and timeline select the same column | VV11-3, VV11-11 |
| VV8-15 | section headings 32px, gaps ≥ 80 | — (the heading style is SectionHead, unchanged) |
| VV8-16 | notice → rail → columns | the smoke test (notice before the workspace) |
| VV9-1 | no Making changes card; header "+ New version" | VV11-13 / VV9-2..5 use the header's "+ New version" |
| VV9-6 | the rail is the wide manuscript card | VV11-2 (no rail, no manuscript card) |
| VV9-7 | a column's step bars | VV11-8 (steps equal the facts) |
| VV9-8 | tree cards one height, steps above foot | — |
| VV9-9 | v9's day one (first card, steps, example) | VV11-13 |
| VV9-10 | the first save removes the example | VV11-14 |
| VV10-1 … VV10-12 | the manuscript card, columns, pager, "+ Add a change" link, long slips, "and n more", keyboard order in a column | VV11-7 (the field always visible; Enter, paste, remove), VV8-11 ("and n more" opened before reading samples) |

## Re-pointed

| Lock | Change |
|---|---|
| VV8-11 | reads the open version (select its tile; Results for the rows and figure, The changes for the samples) instead of its column; v8's "{n} queries" line is read from "See all {n} in the Query Centre" |
| VV9-2 | "New version from this" is the open version's bar button (select the tile first) |
| VV9-4 | after Save the new version's tile is selected and it is open and in view (was: its column) |
| versionsV7/8/9 `openBook` | waits for the list's tiles (was: tree cards / columns) and the new day one |
| VV9 doors | the header's "+ New version" is `[data-vv2="header"] [data-mph="new"]` |

## Kept unchanged

VV7-14 (Pick them's late line), VV8-5 (the panel's errors), VV8-13 (the panel's "i" buttons), VV9-3, VV9-5, VV9-11.

## Elsewhere

- `wsHeaders.measure.ts`: the `versions` entry (navy header) and its block-T entry are retired; Versions has Query
  letters' header now. `wsHeadersShots.measure.ts`: its `versions` entry is retired.
