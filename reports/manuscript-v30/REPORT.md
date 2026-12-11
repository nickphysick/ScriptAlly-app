# Manuscript v30 — BRIEF-1 (materials-four-tabs-v1)

Branch `manuscript-v30` (pushed, NOT merged), cut from `747c6da6b` (dev/line2-pk70-syn1-cv782-mh1, which dev was serving).
Dev serves `index-CA45hCeR.js`, built from the pushed tip `9e003617a`: https://scriptally-dev.web.app/manuscripts

## 1. False premises

- **"Versions is the only Pro-marked page."** It is not: every `pro: "materials"` mark exists too. I stopped at Step 0;
  you ruled that only Versions' own gate moves to its segment, and every `pro: "materials"` mark stays as it is. Done.
- **"Change railNav.ts / shellV2Nav.ts."** Neither has a Versions entry. Tabs, rail and sidebar all read
  `workspaceNav.ts`, the one file changed (your ruling).
- **`.qv-note` / `.w-hk`.** Those are class names from older refs. The built ones are `.v14-note` and `.v14-hk` (your ruling).
- **The stored pitch synopsis.** Every manuscript on the emulator harness (a copy of the dev account, exported 2 Nov) has
  0 characters in it. Its saved synopsis documents hold 23, 23, 23 and 0 characters. I did not read the live dev
  database (that needs `ALLOW_LIVE_FIRESTORE`). The field is not drawn now, and it is not deleted.

## 2. What changed (one commit per phase)

| Commit | Phase |
|---|---|
| `4aec3af75` | Step 0: the design pack copied into `design-refs/materials-four-tabs-v1/` and enrolled |
| `15dbcaa31` | 1 · One page, two views. `/manuscripts` (The book) and `/manuscripts/versions` (Versions) are the same element, so the header never remounts. Switch `MsSwitch`: "The book", "Versions" with the live count. The tab is renamed "Manuscript" and Versions leaves the nav. Versions' Pro gate moves to its segment (`versionsLocked`). |
| `a210cabf0` | 2 · The navy header has no drawing slot (`art={null}` → `wsnh-hd--noart`, title at 48px) |
| `3d91cf2a8` | 3 · The book: the logline on the page, the Elevator pitch card (7/12) and Details card (5/12), the synopses strip. v29's desk, frames, styles and helpers are deleted. |
| `01b276f03` | 4 · Versions: one heading row ("Versions", count in a navy circle, "+ New version"); the notice is a full-width blush bar with "Pick them"; the hawk is gone; `SHOW_VERSION_PERFORMANCE = false` and `SHOW_BATCH_TRACKING = false` |
| `4e761a0d8` | 5 · Measured (MS30). The first run caught a real fault: the embedded Versions root kept Query letters' doodle ground and a 32px inset, so it read as a box inside the page. That is fixed, and both card bands are now one height. Old locks retired or re-pointed. |
| `9e003617a` | The full suite's one new failure: `phoneV5.test.ts` pinned the gate line that Phase 1 moved into `versionsLocked`. I re-pointed the test; the behaviour assertions are unchanged. |

**Checks.** `tsc` reports 0 errors and the build is clean. Full Vitest: 4 failed, 14,829 passed, 3 skipped. Three of the
four are the baseline (dates, todoNudgeClosePhase6, marketingTokens). The fourth was the phoneV5 failure, fixed after
that run in `9e003617a` and green on its own rerun. I did not rerun the whole suite after that fix.

**Unit tests.** `msv30.test.tsx` (P1a–P1f, P2a–b, P3a–i) and `lib/manuscriptV30.test.ts`, which I saw fail against empty
stubs before writing the code. P1e I also saw fail, by forcing `locked={false}`. The drawer and its Undo are proven by
the existing `msv29.test` F1–F3 and by MS30 M6, which opens the drawer from the Versions view.

**Measured.** `tests/e2e/manuscriptV30.measure.ts`: 68 of 68 checks green at 1100, 1288 and 1680. Readings are in
`readings.json` next to this report.

| Check | Result |
|---|---|
| Header's box on both views | Identical to the pixel at every width. After a switch it is the same DOM element (no remount), at the same box. The switch is the same too. |
| Header against Materials overview's navy header | Top 144, left 112 in the window frame at 1288 and 1680; width and height equal |
| The two cards | Bottoms and bands level at 1288 and 1680 (pitch 954.3 / details 954.3 at 1288). They stack at 1100. |
| Notice bar | Left and right equal the workspace card's at all three widths, and the Versions view spans the header's width |
| Tabs | No Versions tab; the tab reads "Manuscript" |
| Addresses | Both open their own view; the switch changes the address |
| Pro lock | Behaves as before (see 4) |

Screenshots are in `shots/`: `book-` and `versions-` at 1100, 1288 and 1680, plus `versions-edit-drawer-1288`,
`versions-slim-1288/1680`, `free-book-1288` and `free-versions-1288`.

**Slim sticky header: still works.** It is kept, and it reads the new heading row (`data-vv14="head"`). Hidden at the
top. Once the heading row has scrolled out it shows pinned at the scroller's top (bar top 0, 52px tall), and it hides
again when you scroll back (M8 at 1288 and 1680; `shots/versions-slim-*`).

## 3. What I could not do

- I did not read the live dev database for the pitch synopsis (see 1).
- I deployed hosting only. `deploy:dev` would also redeploy `functions:smartImportMap`, but functions are unchanged, so I
  followed CLAUDE.md's hosting-only rule.
- I did not run the retired and re-pointed older specs (wsHeaders, MSV27/28/281, VV14, VV15, materialsHeading,
  comps782). They collect, but I did not run them.

## 4. The Versions segment for an account without Versions

Forced with `sessionStorage["sa.dev.versionsFree"] = "1"`; the screenshot is `shots/free-versions-1288.png`.

- **What it shows.** The segment reads "Versions 5" with a blush **PRO** chip; The book has none.
- **What it does.** Pressing it opens the Versions view, under the same header and switch. There, v12's lock card
  ("Versions · part of Pro", See plans, How it works) sits over the view's content, which is shown faded and is inert.

This is the same lock as before, moved under the switch.

## 5. Decisions the brief did not settle

**The book**
- "About {s} seconds" is never under 5 while the pitch has words. By the formula alone, six words or fewer would read
  "about 0 seconds".
- The synopses count includes retired synopses. They are still saved.
- With no pitch, the band shows no Copy or Edit, and the card shows an "Add your elevator pitch" link and no footer.
- With no queries, the navy cell shows 0 and "Log a query".
- The details cells are not controls; Edit is in the band, as in the reference.
- Both card bands have the same minimum height (67px) so the headings sit level. The reference's bands differ by the
  Copy button.
- With no manuscript, the Versions address shows the book's empty state.

**The switch and the header**
- The count chip is hidden at 0.
- The PRO chip is page-local and blush. The shell's PRO tag is ink-styled.
- The empty and loading headers have no drawing either.

**The Versions view**
- It has no grid of its own and none of the 160px Materials margins: it takes the Manuscript column's width (the header's).
- Its heading is an h2; the page's h1 is the book's title.
- The count is the number of live versions, the same as the switch's.
- The hawk image file stays in `public/`.

**Navigation and tests**
- Versions stays in the search palette, outside the nav.
- `/manuscripts/versions` lights the Manuscript tab by prefix, and the bar names it "Manuscript".
- I skipped the old locks whose subject is gone by name rather than deleting them, as the repo does
  (`tests/e2e/RETIRED-manuscripts-v29.md`).
- wsHeaders no longer compares the Manuscript title's left edge with the Query Centre's.

## 6. Places that still name Versions

- These all go to `/manuscripts/versions`, which now opens the Versions view. None names a tab:
  - `Queries.tsx:6573`
  - `SubmissionPackages.tsx:228`
  - `MaterialsOverviewPage.tsx:100`
  - `pathFor.ts:40` (`"Versions"` sub-page)
  - `searchPalette.ts`
  - the phone redirects
- Copy that still says "the Versions page": `packages/v26/Pk26Drawer.tsx:240` ("…is on the Versions page"). Packages is
  outside this brief, so I left it.

## 7. Owed to prod

Nothing deploy-specific: no rules, functions or data changes. The branch is not merged. Merging and deploying to prod are
yours.
