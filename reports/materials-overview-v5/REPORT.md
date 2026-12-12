# Materials overview v5 — the list and the ranked sidebar (12 Dec 2026)

Branch `materials-overview-v5`, cut from the line dev served at the start (`…-msv32-tlc2-mbg1` @ 1aeac3703,
`index-Cyj3Qqmh.js`). Pushed, NOT merged to main, nothing to prod.

## 1. False premises
1. **The ref is the oracle for copy, but it and the brief disagree on one line.** On day one the ref labels a row with
   something saved "Saved". The brief's "In use / None in use" rule is written without a state. I followed the ref on
   day one and the brief up and running.
2. **"Delete a component file only if nothing else imports it":** no component file existed to delete. The tiles, the
   cards and the manuscript container were all inline in MaterialsOverviewPage.tsx; see §3.
3. **The old block's sheet was not only the old block's.** Two of its rules (`.mov .mov-card`, `.mov .mov-pcs`) also
   gave the "How everything comes together" journey's Query letters box and package parts their padding, radius and
   shadow. Deleting them would have changed the journey, so both are kept and labelled.

## 2. Step 0
- **Dev line:** `…-mbg1` (`index-Cyj3Qqmh.js`).
- **The four branches:** materials-fixes-v2, materials-margins-v1 and manuscript-v32 are on it. So is
  materials-backgrounds-v1, apart from its last report-only commit (caadb03ea), which landed after the merge.
- **Where the Overview lives:** src/components/materials/overview/MaterialsOverviewPage.tsx and materialsOverview.css.
- **What it rendered up and running:** as believed. The navy header; the manuscript container with five tiles; Current
  package / Currently being sent; Most used; Not in use; the blush missing card.
- **The counting,** all in lib/materialsOverview:
  - counts: `selectMaterialsOverview` (`o.versions.count` and so on);
  - in use: `selectRunning` `inUse` and `strip`;
  - Most used: `selectRunning`'s per-query tally, then the top item per kind;
  - the missing count: `run.missing` (no letter, no version or no sample). Its link is
    `queriesForIds(ids, "With materials missing")`, which goes to the Query Centre filtered to those queries;
  - "asked for more": `isMore` (lib/versionsV2, the analytics row's `reachedRequest`), the meaning Versions and
    Submission packages count by.
- **Landing on a shelf:** `/materials/library#<shelf>`. MaterialsLibraryPage reads the hash, opens the shelf and
  scrolls it to the top. `?new=<shelf>` also starts that shelf's add.
- **The Versions tab:** `/manuscripts/versions`, plus `?new=1` for its New version panel (it keeps its own gate).
- **Red gates:** none. The checksum matched (36b85293…), the Overview is on the line, and "asked for more" exists.

## 3. What changed
| Phase | Commit | What |
|---|---|---|
| 1 | d1adedcf2 | The list "Everything on file" replaces the manuscript container, the tiles, the in-use card, Most used, Not in use and the missing card |
| 2 | d5817dea2 | The ranked sidebar: `rankItems` / `ratePct` with their tests |
| 3 | 610c98a6e | The blush line |
| — | 65380876a | Measurement (MOV5), screenshots, decisions |

- **Phase 1, the list.**
  - The ref's stack of sheets and tree, with the app's icons: Manuscript is the nav's `Library`; the rest are the
    Overview's own.
  - Day one: full width, no sidebar, no blush line. Nothing saved shows the add link and a dash. No manuscript shows
    "+ Add your manuscript", with the other six dimmed.
  - The journey beneath is unchanged (56px above its heading, as before).
  - `selectRunning` lost the card, Not in use and the per-kind Most used. Its tally now records, per saved item, the
    queries and those that asked for more.
- **Phase 2, the sidebar.** The sheet's CSS went in with Phase 1's port, since it is one block of the ref.
  - 372px wide, a 20px gap, tops level. It drops beneath the list below a 1200px window.
  - Most sent by default; the choice is never stored.
  - Response rate leaves out items with fewer than five queries. With none left it shows "Nothing has gone out with
    five queries yet."
  - Ties: more queries, then the name A to Z.
- **Phase 3, the blush line.** The old card's count and link. Hidden at nought, on day one and in the How view.
- **Files:** none deleted, because there were no separate component files. Constants deleted from the page: `TILES`,
  `TILE_ADDS`, `MOST_USED`, `NOT_IN_USE`, `MISSING_*` (except the chip), the container's words, `CHANGE_PACKAGE`,
  `SAVE_AS_PACKAGE` and the others listed in the Phase 1 commit. Kept: `TILE_DIM` (the dimmed rows' line) and `CountUp`
  (the journey's step 5).

## 4. Couldn't do, or decided
- **No manuscript was checked in the source smoke test only.** The harness writer always has manuscripts.
- **A row with nothing saved shows its add link up and running too,** not only on day one. "None in use" would be
  wrong for a type with nothing saved. On the harness this shows on Comparable titles.
- **Every add opens cleanly from the Overview.** Each row's add uses the journeys the old tiles used (Versions
  `?new=1`, the four shelves `?new=`, packages `?new=1`). MOV5 confirmed the comps add's address.
- **Most sent ranks only items sent at least once.** With none, it shows one sentence that isn't in the ref: "None of
  your queries records a saved version, letter, comparable title, synopsis, supplementary material or package yet."
- **"Every saved item" means live items:** archived versions and retired letters, synopses and packages are left out.
- **The 1200px step is a media query, as in the ref.** It is not a container query.
- **The elbow line is 1.5px in the sheet,** but Chromium draws 1px at a pixel ratio of 1. The ref has the same 1.8px
  gap under the parent's icon (measured in both).
- **Stale measurements:** materialsOverview, materialsOverviewV4 and materialsFixesV2 read the old tiles and cards on
  the Overview. They were not rewritten.

## 5. Gates
| | Baseline | Final |
|---|---|---|
| Type check | 0 errors | 0 errors |
| Build | clean | clean |
| Vitest | 3 known failures (dates, todoNudgeClosePhase6, marketingTokens), 14,952 passed | the same 3, 14,956 passed |

- **Ranking tests:** 10. Three mutations of `rankItems` (the floor, the share comparison, the zero filter) each turned
  them red.
- **MOV5:** 51 of 51, run once on the emulator's seeded writer:
  - seed-ms-1 up and running at 1288 and 1680, and at 1100 beneath;
  - cv25-ms-empty for day one;
  - 11 shams, each check run on a page broken on purpose, all read red.

## 6. Dev
- **The deploy target had moved.** By deploy time, dev had moved to the To-do workspace session's line (`…-mbg1-tw2`,
  `index-Bm-al2md.js`). This branch was merged into it as `…-mbg1-tw2-mov5` @ f82573009; the two share no files.
- **Gating the merge:** tsc clean; 1,651 tests in materials, shell and todo.
- **Deploy:** hosting only; no functions or rules changed. Dev serves `index-CaRZwr3S.js`:
  https://scriptally-dev.web.app/materials
- **Main and prod:** nothing went to main or prod.
