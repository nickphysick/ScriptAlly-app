# Materials overview v4 — report (brief 3, 11 Dec 2026)

**Branch:** `materials-overview-v4`, cut from the line dev was serving: `dev/line2-pk70-syn1-cv782-mh1-msv30-tov1-msh1` @ 5f9d8b8f2, `index-B0z0u9og.js`. Briefs 1 (c51521978) and 2 (7e80007bc) and Tasks overview v1 (7fd1c17ce) are on it. NOT merged to main. Step 0: [STEP0.md](STEP0.md). Pack hashes: all 8 OK.

**Dev:** https://scriptally-dev.web.app now serves `index-BwUrBVQp.js`, built from `dev/line2-pk70-syn1-cv782-mh1-msv30-tov1-msh1-tos1-tov11-qct1-mov4` @ 0ef607492. Hosting only.

---

## 1. False premises

1. **"What goes with it gains a Supplementary sub-container."** It already had one. I kept it and made it type-first, like the other boxes.
2. **Step 0 said "See these queries" could only open the Query Centre unfiltered. That was wrong.**
   - `queriesForIds(ids, from)` (lib/queriesFilterParam) already opens the Centre on exactly the given queries, with a chip.
   - The link uses it, and nothing in the Query Centre changed. STEP0.md is corrected.
3. **The harness's "package in use" manuscript has none.**
   - "The Smoke Test" (seed-ms-1) names `activePackageId: pkg-h22iuu9vx`, but no such package exists. As seeded, it shows "Currently being sent", which is correct.
   - For the "up and running with a package in use" state, the spec writes the package "Autumn agents" (the Post-R&R version and the Voice-led letter), sets it in use, and removes it in the same run.
4. **The Overview could never show "no manuscript" after a reload.** This bug predates the brief; the fix is in section 2.
   - **What went wrong.** On a reload, `db.tsx` refuses a cached empty snapshot and waits for the server to confirm it. A listener without `includeMetadataChanges` is never told of that confirmation, because only the metadata changes. An account with no manuscript sat on the skeleton for ever.
   - **Where else it might show.** Every page that reads `materialsReady` can stall the same way. No other page's own logic was changed.

## 2. What changed

Three phases, one commit each, plus a measurement commit:

| Commit | What |
| --- | --- |
| 444f3af9c Phase 1 | **The header.** `packages-hero-boxes.png` goes in the `materials-header` art slot. The "for" line reads "Everything saved for {title}" (or "Everything you send to agents will live here" with no manuscript), and "How it all fits together for {title}" in the journey view. Header actions: "+ Add your manuscript" with no manuscript; otherwise "+ Add material" (the four shelves, `/materials/library?new=…`), plus "How everything comes together" once up and running. **Which state shows:** `overviewMode`: up and running once the manuscript has a query. |
| 843946fc8 Phase 2 | **Day one.** The tiles get add links, and dim with no manuscript. Steps 1–3 sit in a dashed outline labelled "Your pick of each is saved together as a package". The sample is tagged "Goes with the query, not the package". Steps 4 and 5 are joined by the two-into-one merge. Each step has its adds. The package gate line shows until there is a version and a letter. Boxes are type-first. The slim bar is gone. Versions gets a `?new=1` door that opens its own New version panel. **Fix:** the db.tsx readiness fix (see below). |
| e07cc5391 Phase 3 | **Up and running.** The tiles show what is in use. The in-use card has two forms. Then Most used, Not in use (eight shown, then See all) and Queries with materials missing. "How everything comes together" swaps the journey in, with no tiles and no adds. |
| Phase 4, measurement | The new spec `tests/e2e/materialsOverviewV4.measure.ts`, the old `materialsOverview.measure.ts` adapted to v4, and the screenshots. It also fixes two bugs the measurement found (below), each locked by a test seen red first. |

**Two bugs found by measurement and fixed in Phase 4**

1. **The step navigator's "5" jumped to step 4** (MOV-NAV caught it).
   - **Cause.** The selector `${PANELS}[data-mov="s5"]` binds the id only to the last alternative of the list, so `:scope > .mov-pn` matched step 4 for any id.
   - **Fix.** `panelOf(id)` puts the id on every alternative.
2. **The db.tsx confirmation listeners were registered before the readers** (MOV-HOLD caught it).
   - **Effect.** On a slow network the user document queued behind them, and sign-in stayed busy for minutes.
   - **Fix.** They are now registered after every reader, so the order the app requests data is unchanged. The order is locked.

**Files**
- `src/lib/materialsOverview.ts`: `overviewMode`, `selectRunning` and the copy constants. These are pure, with unit tests seen red first, including the empty case for every list.
- `MaterialsOverviewPage.tsx` and its CSS.
- `ArtSlot.tsx`.
- `VersionsV2Page.tsx`: only the `?new=1` reader.
- `db.tsx`: the `MAT_SYNC` confirmation listeners only. The readers' rule is untouched.

**The db.tsx fix is outside the brief's list.**
- It is in shared data plumbing, not the Overview.
- Six listeners, one per collection, each with `includeMetadataChanges`. Each marks its collection loaded on its first server snapshot, then stops.
- **Cost.** They share the readers' watch targets, so they add no reads.
- **Lock.** materialsReadySync.test.ts.

**Correction 6: every tile count is its shelf's count.** The Overview now counts supplementary with `extrasOf`, as the shelf does. M1 checks every tile against `/materials/library`'s count circles in four states.

## 3. What I could not do

- **New package pre-fills the version only.** Pre-filling the letter, synopsis and extras would change Submission packages' journey, which the brief does not cover.
- **There is no "no letter" or "no version" filter in the Query Centre.** The link filters by ids instead, so it works without one.

## 4. Decisions the brief left open

These are mine, and each is easy to change.

**Tiles**
1. A zero tile shows a greyed 0, not "None yet".
2. Day-one tiles stay buttons to their pages, as built.

**Header and adds**
3. "+ Add material" lists the four shelves only. Version and package adds stay on their steps and tiles.
4. "Create a package" stays usable while the gate line shows, as in the reference.
5. "Log your first query" became the "Log a query" add. It is hidden when there is no manuscript.

**Journey**
6. The journey animation's selectors went from child to descendant combinators, so the outline's panels still animate. Timings are unchanged.
7. Box type labels are pluralised by count ("Query letters").

**Up and running**
8. "Go back to {package}" sets both the version and the letter to the package's, with one Undo for both.
   - It is offered only when every piece it would set is live.
   - It is hidden when the version would change and Versions is locked.
9. Most used breaks ties by the most recent send. Its rows are ordered by count, then version, letter, comparable title, sample, synopsis.
10. Not in use dates: "last sent this week" means within 7 days. Otherwise "last sent in {Month}", with the year added when it is not this year. Within each kind, the most recently sent come first, never-sent last.
11. The missing card's line reads "Queries you've logged that don't say which of these went with them." The reference said "aren't linked to one of your saved materials", which overstates what the counts measure.
12. A comparable title counts as sent with a query when that query's letter names it.
13. Supplementary counts as sent only through a package. A query records extras no other way.
14. How-mode is not in the URL. It resets when you leave the page.

## 5. Owed to prod

- Hosting only: no rules, no functions, no data change.
- Nick's call when the line merges.

## 6. The dev link

https://scriptally-dev.web.app/#/materials

**Dev moved twice while this brief ran.**

| When | Dev served | Line | My response |
| --- | --- | --- | --- |
| At the start | `index-B0z0u9og.js` | the msh1 line | cut the branch from it |
| By the time I merged | `index-D_5Sh9Qe.js` | `…-tos1-tov11` (Tasks overview v1.1, another session) | merged onto it as `…-tov11-mov4` @ 847cc9dfd, pushed, and ran the full suite on it |
| Just before deploying | `index-DSCIkyx0.js` | `…-tov11-qct1` @ 59a528d84 (Query card thread v1, another session) | the deploy check stopped; merged onto it as `…-tov11-qct1-mov4` |

**`…-tov11-mov4` is superseded.** It is pushed but was never deployed. It lacks Query card thread v1, so it must never be deployed. Delete it when convenient.

**What was deployed**
- Line: `…-tov11-qct1-mov4` @ 0ef607492. Clean merge.
- Gates on the merged line: tsc 0; the full suite with only the known three failures (14917 passed); dev build clean.
- Deployed from a clean checkout of the pushed tip.
- Before: dev served `index-DSCIkyx0.js`. After: `index-BwUrBVQp.js`, matching the build.
- Served chunk `AppRoot-CfuVt9sW.js` carries the brief's code: "Currently being sent", "Queries with materials missing", "How everything comes together", `packages-hero-boxes.png`.

**Next dev deploy** builds on `…-qct1-mov4`.

## 7. Screenshots

Each state at 1288, 1680 and 1100 (`{state}-{width}.png`):

| State | Files | Data |
| --- | --- | --- |
| No manuscript | `no-ms-*` | a fresh emulator account |
| Manuscript only | `ms-only-*` | DB60 Pre-query |
| A few things, no query | `few-*` | a version and a letter added for the run |
| Up and running, package in use | `pkg-*` | The Smoke Test with "Autumn agents" |
| Up and running, none in use | `nopkg-*` | Harbour of Glass |

Also:
- `pkg-changed-1288.png`: the letter moved off the package's. Shows "Currently being sent", Changed, Save as a package and Go back.
- `pkg-how-1288.png`: the journey view.

## 8. The four questions

### What each in-use reader fell back to

**Harbour of Glass** (no stored choice, no package):
- Version: `inUseId` fell back to the newest live version, "Fast-paced opening".
- Letter: `inUseLetter` fell back to the first live letter, "Query letter v3".
- Package: none in use.
- Synopsis and supplementary: "None chosen".

**The Smoke Test as seeded:**
- The package id is dangling, so no package is in use.
- Version and letter have no stored choice, so they fall back the same way.

**With "Autumn agents" set:**
- All three readers use the stored choice, and the card shows "Current package".

### How "no sample recorded" was decided

A counted (not Withdrawn) query counts as having no sample when `sampleOfMaterials(q.materialsWanted)` returns null.
- This is the same reader the Overview's sample step and latest-query card use, not a second definition.
- An agent who asked for no sample is stored as nothing, so it reads the same as "not recorded".
- On Harbour of Glass this is all 8 queries, because the seed records no sample anywhere.

### Does "Save as a package" open pre-filled?

**Partly.** It opens `/queries/packages?new=1&version={in-use version}`, so the New package journey starts with the version picked (M3 checks the URL). The letter, synopsis and extras are not pre-filled (see section 3).

### Does "See these queries" open a filtered Query Centre?

**Yes.** It opens `/queries?ids=…&from=With materials missing`: exactly the queries counted on the card, with a chip. On Harbour of Glass, M2 checked that the ids are all 8 queries.

## 9. Checks

**Baseline** (5f9d8b8f2)
- tsc 0
- Build clean
- Vitest: 3 failed, 14849 passed, 3 skipped. The 3 failures are the known ones (dates, todoNudgeClosePhase6, marketingTokens).

**Each phase**
- tsc 0, build clean, targeted Vitest green.
- Overview and lib: 93 tests.

**Measurement** (`materialsOverviewV4.measure.ts`, emulator, 1288/1680/1100): 9/9 pass. The last four only pass after the fixes listed below; each was rerun on its own once fixed.

| Test | What it checks | Result |
| --- | --- | --- |
| V-SHOT ×3 | All five states at three widths, and the journey view (no tiles, no adds). | pass |
| M1 | Tile counts equal the shelf count circles: manuscript only, a few things, package, no package. | pass |
| M2 | Harbour of Glass against hand counts. **In-use card:** Currently being sent, "Not saved as a package.", Fast-paced opening; synopsis and supplementary "None chosen". **Most used** (of 8 queries): Query letter v3 6 (75%); Fast-paced opening 4 (50%); Synopsis, 1 page 4 (50%). The bar's drawn width is within 0.74–0.76 of the row. **Not in use:** 10 rows, 8 shown, then "See all (10)", with the dates and Never sent. **Missing:** 1 / 2 / 8. "See these queries" ids are all 8. | pass |
| M3 | Current package with Autumn agents. Letter moved: Changed on the letter row only, and the note's wording. Go back writes the package's letter (read from Firestore); the toast's Undo puts the moved one back (read from Firestore). Save as a package carries `version=bv-rr`. | pass |
| M4 | The header box is at the same top, left and width as Analytics' at all three widths. The drawing has loaded. | pass |
| M5 | `/manuscripts/versions?new=1` opens the New version panel and strips the parameter. | pass |

**Fixes made during measurement**
- The new card's `data-mov` clashed with the existing "In use" badge. It is now `in-use-card`.
- M3 now uses a package that actually exists.
- The Undo click targets the toast's own button.

**Old spec** (`materialsOverview.measure.ts`): adapted to v4.
- It opens the How view for its journey checks.
- The probe reads the outline's panels, four trunks plus the merge, and no bracket.
- MOV-TOP, MOV-TOP-SELF and MOV-COUNT are retired:
  - the slim bar is gone;
  - M1 replaces MOV-COUNT.
- The spec runs in Playwright's default mode, not serial, so one failure no longer hides the rest.

**Old spec results**
- **Full run** of both specs together, on the final source: 35 of 38 passed.
- **The three failures were the spec's own staleness**, fixed and rerun on their own, all passing:
  - two planted breaks that no longer broke anything in v4's markup (MOV-TILE-SELF T2, MOV-SELF M3);
  - MOV-T reloaded without reopening the How view, and then caught a box lifted by the mouse hovering over it.
- **What now passes:**
  - MOV-M at all nine state/width combinations (lines, the four trunks, clipping, overlap, click targets ≥24px, the navigator covering nothing);
  - MOV-T: every panel plays and is final in 0.57–0.70s;
  - reduced motion, no IntersectionObserver, the grid at 900 and 768, the skeleton held past 6s (MOV-HOLD), MOV-NAV (all six steps land), and MOV-N with the four tabs.

**One unexplained stall**
- Twice in long runs, the page sat in "loading" for 30s or more on an emulator manuscript.
- Neither reproduced on rerun; each open now logs its settle time, at 24–74ms.
- The likely cause is the emulator's own slowness under load: `materialsReady` deliberately has no 6s net. I could not rule out something else.

**Full suite** on the final source: 3 failed, 14895 passed, 3 skipped. The 3 are the known ones. tsc 0, build clean.
