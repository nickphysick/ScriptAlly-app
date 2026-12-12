# Materials fixes v2 + Manuscript v31 — Step 0 (12 Dec)

**The line.** Dev served `index-BntpNAdq.js` from `dev/line2-pk70-syn1-cv782-mh1-msv30-tov1-msh1-tos1-tov11-qct1-mov4-cb17-qct11`
@ 0ff85d052, the Query card thread v1.1 line. The branch `materials-fixes-v2` was cut from it.
- manuscript-v30 is on it in full.
- Of materials-shelves-v1 and materials-overview-v4, only each branch's final report commit is missing; all their code is on it.
- "Materials fixes v1" never ran: there is no branch for it, local or remote.

**Pack.** `materials-four-tabs-v5-pack.zip`. `shasum -a 256 -c SHA256SUMS` gives 5 OK. Committed at 17fafbd9a.

**Baseline** (0ff85d052):
- tsc 0, build clean.
- Vitest: 3 failed (the known three: dates, todoNudgeClosePhase6, marketingTokens), 14921 passed, 3 skipped.

## What the line holds

**A1, the Materials page header** (`/materials/library`)
- Built: `materials/library/MaterialsLibraryPage.tsx` uses `materials/MaterialsPageHeader` (`.mph`).
  - Typewriter title at 56px, 20px line, a 45px button, a bottom hairline.
  - Its line is "Everything saved for {title}"; the "+ Add material" button opens a four-item menu.
- Submission packages' header is `packages/v68/Pk68Head.tsx`, the `.pk68-top` part:
  - h1 in Special Elite at 30px/1.15, a 15px serif line that doesn't wrap;
  - a 38px button (`.pk68-btn.is-p.is-lg`, 14.5px, radius 8), vertically centred;
  - 58px above the h1.
- Pk68Head is not shareable: it also draws "My packages" and the Live/Retired tabs, and Submission packages is do-not-touch.
- So A1 and B1 get a new shared part, `shell/PlainPageHeader`, with `.pk68-top`'s values copied.
- "Compact button": Packages' is the 38px `is-lg` button, not its 32px compact one. Matching to the pixel wins, so 38px.
- Side margins differ by page and are not changed:
  - Packages uses `pk65-margins` (12.5vw, up to 160).
  - Materials uses `mat-margins` (7.5vw, up to 96).
  - Manuscript uses its own column (`ms30-col`).

**A2–A4, the shelves**
- `materials/library/Shelf.tsx` (`Shelf`, `ShelfGrid`, `ShelfCard`) has a 32px typewriter heading and the add button at the heading's right (`data-msh="add"`).
- It is used by four shelves:
  - `letters/QueryLettersPage.tsx`
  - `manuscripts/ComparableTitlesPage.tsx`
  - `synopses/SynopsesPage.tsx`
  - `materials/library/SupplementaryShelf.tsx`
- An empty shelf currently draws no grid.
- The ghost card goes last in `ShelfGrid`. It is drawn even when the grid would otherwise be empty, and never in the retired grids.

**A5–A6, the Overview**
- `materials/overview/MaterialsOverviewPage.tsx`: `WorkspaceNavyHeader` with `overviewLine` ("Everything saved for {title}"), then `Tiles`.
- In the How view, `howLine` reads "How it all fits together for {title}".
- `TileIn` draws a 0 as a greyed numeral (`.mov-ot-c.is-zero`).

**A7, the footer**
- `shell/AppFooter.tsx` is mounted at the foot of Queries.tsx, QueryAnalytics.tsx and ResponsesPage.
- ⚠ **False premise:** Manuscript mounts it ONLY in its empty and just-deleted states, not on a book's page (v27's decision, kept by v30).
- So "exactly as Manuscript mounts it" means as Query Centre and Analytics do: the last thing in the page's column.

**B1–B3, the Manuscript header and tabs**
- `manuscripts/v12/ManuscriptPage.tsx` draws `v27/MsHeader` (`WorkspaceNavyHeader`, with a collapsed bar) and `v30/MsSwitch` (the segmented control with the PRO tag).
- Versions is `versions/VersionsV2Page` `embedded`. Its heading row "Versions ⑤ + New version" is `versions/v14/V14Head` `.v30-vhd`.
- Two things read that row, so both are re-pointed when it goes:
  - the pinned "Versions + New version" bar (`v15/V15Slim`, which shows once `[data-vv14="head"]` scrolls away);
  - the guide's "add" step, which points at `[data-vv2="header"] [data-mph="new"]`.
- "+ New version" in the header reuses Versions' own `?new=1` door from Materials overview v4. It opens the existing New version journey, and opens nothing while locked.
- The empty and just-deleted states keep v21's navy header ("both views" are the book's two views).

**B4–B6, The book**
- `v30/MsBook.tsx` draws `LoglineRow`, `PitchCard`, `DetailsCard` and `SynopsesStrip`; their styles are in `msv30.css`.
- The readers for B4/B5 exist: `mainGenre`, `alsoGenres`, `ageDisplay`, `seriesWord`, `statusWord`, `sinceShown`, `pitchFootLine`, `queryFoot`.
- `LoglineRow`, `PitchCard` and `DetailsCard` are replaced, in the same commit, by the jacket band and the two columns.

Nothing here changes what gets built, so the run goes on.
