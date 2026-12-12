# Manuscript v32 — The book as tiles (12 Dec 2026)

Branch `manuscript-v32`, cut from the line dev served (`…-mfx2-mmg1`, `index-DYKTuu4K.js`, containing materials-margins-v1).
Pushed, NOT merged to main. Pack: design-refs/materials-four-tabs-v10 (shasum: 5 OK).

Measurements:
- MSV32 (`tests/e2e/manuscriptV32.measure.ts`): 57 of 57 green. Readings are in `readings.json`; screenshots of each
  width, the three empty states and the Edit drawer are in `shots/`.
- The margins and footer measurement (MMG1), re-run on the tiles: 76 of 76. Its v31 column checks were retired.

**False premises**
- "See them … linking to the Query Centre filtered to this book, as the current 'See them' link does": the current link
  isn't filtered. It opens the Query Centre with every query, and the Query Centre has no per-book filter to link to.
  Both "See them" links keep that built behaviour, unchanged.
- No harness manuscript has an elevator pitch. To check Copy and Edit on the pitch, the measurement sets a logline and
  pitch on `vv7-ms` and puts them back in the same run.

**What changed**
- The book is now five tiles on a 12-column grid with 20px gaps, in this order:
  - Identity (8 columns, sand): a 110px cover, the title at 40px, "by" the author, and the genre chips.
  - Status (4 columns): the status, the count at 56px, "queries sent since {date}" and See them. With no queries it
    shows "No queries sent yet" and Log a query.
  - Logline (12 columns): the drawing at 130px and the logline at 27px.
  - Elevator pitch (8 columns).
  - Book details (4 columns, top-aligned, its own height): label 110px left of the value.
- Copy and Edit are now quiet icon buttons: 32px high, ink on a 6% tint on hover, the app's focus ring. Copy, the edit
  drawer and undo are unchanged.
- Below 1280px every tile takes the full row.
- v31's jacket band, two-column sections and white details panel are deleted, with their CSS and tests.

**Checks at 1100, 1288 and 1680**
- Tile order and spans are as above.
- Identity and Status end level at 217px.
- The logline tile spans the full width.
- The details tile is no taller than its content.
- Nothing overflows its tile, at 1100 included.
- Copy puts the exact text on the clipboard and says Copied. Edit opens the details drawer, and Escape closes it.
- The empty states show "Add your logline", "Add your elevator pitch" and "Log a query".

**What I couldn't match**
- From 1280 up, the pitch tile stretches to its row's height when Book details is the taller tile. The reference does
  this too (`.bn-p` has no top alignment), so I kept it.
- The tab bar keeps its built 40px to the tiles; the reference has 42 (34 plus `.bn`'s 8).
