# Dashboard "Coming up" v1 — report

Branch `dashboard-coming-up-v1`, cut from the line dev served at the start: `dev/…-pol11-tnd2-dbw1` @ **ec741d647** (`index-BWytkkWY.js`). Not merged to main. Nothing deployed to prod.

## False premises and corrections

1. **The design ref was not in `design-refs/`.** It was in `~/Downloads/dashboard-coming-up-v6.html` with the exact SHA256 (`e4edfcf8…19aac`). It has been copied in and enrolled in `.refhashes.json`, so no substitute was used.
2. **"Desktop Birds-eye world v1" has landed on dev, but its locks have not.** The dev line holds the lift (a12f06785) and the world (90f2c4f10). Its locks, screens and report commit (a045e2388, `tests/e2e/deskBirdsWorld.measure.ts`) were never merged onto the dev line. The end mark is removed from what dev serves (DeskBirds), so nothing desktop still draws it. This measurement checks DeskBirds at All, Months and Weeks itself (CU-3b).
3. **The desktop Birds-eye "bar" is not a shared component.** It is inline JSX in `DeskBirds.tsx`, over shared rules in `lib/birdsWorld` and `phone/birds/drawWorld` (`rowSegs`, `segBg`, `hatchAt`, `markOf`, `MARK_SVG`). The card draws its bar from those same rules. The one helper DeskBirds kept privately (`cssOf`) was lifted into `drawWorld.ts`, so no copy exists.
4. **`?view=calendar` only opened Birds-eye when the Queries page first mounted.** Every workspace page stays mounted, so a link from the Dashboard would have done nothing after the first visit. The route's `?view=` now arrives as a prop (`viewParam`, on `statusFilter`'s seam), and Queries switches to Birds-eye whenever the param arrives.
5. **The StatusDot glyph is not the ref's glyph.** The ref sketches solid rings for every stage. The app's StatusDot (which the prompt says to reuse) draws a dashed ring where the agent has asked. The card uses StatusDot, so Partial and Full requested rows show the dashed ring.
6. **The prompt's ruler spacing is not quite the ref's.** The prompt says no label within 52px of the pill or another label. The ref uses 50px between labels. The card uses 52px from the pill and 50px between labels (`CU_PILL_CLEAR`, `CU_LABEL_GAP`).
7. **There is no "ref v1" empty state.** The empty state uses the prompt's own words, with the ruler and Today pill on top, as the populated card has them.

## What landed

| Phase | Commit | What |
|---|---|---|
| 1 | `ba19f9ac4` | Coming up replaces Expected back (`dashboard/cu1/ComingUp.tsx`, `comingUp.css`, `lib/comingUp.ts`), plus the Birds-eye link via `viewParam`. Expected back is deleted: `Dash3Expected.tsx`, `expectedBack` and its copy helpers, the `.d3-ex*` CSS and their tests. |
| 2 | `690147bc8` | No end-of-bar mark: removed from DeskBirds (Months/Weeks) and the phone world (every named zoom), with its CSS. The "!", the today line, the cursor/replay line and the asked-for/pass marks stay. |
| 3 | `1be36d63b` | The measurement (`tests/e2e/dashComingUp.measure.ts`), its fixture and dry-run, and one fix: the tooltip named the serif stack as a literal, which `marketingTokens.test.ts` forbids, so it now uses `var(--sp-serif)`. The decisions entry went into `docs/decisions/dashboard.md`. |

**Dev:** merged onto the line dev served at deploy time, `dev/…-tnd2-dbw1-sbl1` (Sidebar layout v1, `index-DtW6040b.js`, release 5013d4dbe; a clean rebuild of 5013d4dbe reproduced that hash). The new branch is `dev/bew33-clr13-qc1722-pqs1-qc1723-bfl1-nav1-qc1724-ta1-pol1-tnd1-qc1725-pol11-tnd2-dbw1-sbl1-dcu1` @ **3f58023d0**. The only conflict was `.refhashes.json`, where both entries were kept. **Dev serves `index--RWz_Uec.js`** on https://scriptally-dev.web.app, built from a clean checkout of the pushed tip. The next dev deploy must build on `…-sbl1-dcu1`.

## Gates (baseline vs after)

| | Baseline (ec741d647) | After (1be36d63b) |
|---|---|---|
| tsc | 7 errors, all `functions/` "cannot find module" (the worktree had no `functions/node_modules`) | 0 (with `functions/node_modules` symlinked from the primary) |
| build | clean | clean (no error or warning lines) |
| Vitest | 10 files / 1 test failed: the `functions/` suites, for the same missing modules | 1 file / 1 test failed on the first full run (my literal font stack, `marketingTokens.test.ts`), fixed in Phase 3 and re-run green. Nothing else red: 993 files passed. |
| Merged dev tree | — | tsc 0; 158 files / 1,559 tests (Dashboard, Birds-eye, Query Centre, shell, marketing tokens, src/test) green |

## Measurement

`npm run e2e:emu -- tests/e2e/dashComingUp.measure.ts --project=measure`, at 1280×800 and 1728×1117. The fixture is two manuscripts of its own (`cu1-ms`, `cu1-empty`), seeded and deleted in the run. It covers a past date, two send-by dates, two reply-by dates, stage changes inside the window, bars starting before the window, a no-date query that must stay out, and the empty state.

**Green, 5/5 tests.** CU-1: captions at 746.1px on all five rows, today line at 738.1px (1280); 953.0 vs 945.0 (1728). CU-2: 18 bar boxes, none under a caption. CU-3: no end mark on the card, on DeskBirds at All/Months/Weeks, or on the phone world at All/Months/Weeks under All and With you (79 named rows seen). CU-4: 18 and 21 text boxes whole. CU-5: every other card where the baseline build put it, the grid +0.0px. CU-6: the order, the words, 15px glyphs with no disc, 13/16 caption, 15/600 name, 13 italic agency. CU-7: the empty state's words, link and pill.

**Red first.**
- *Baseline build* (`CU_BASELINE=1` on ec741d647): every card lock red at both sizes (no card), CU-7 red, and CU-3 red on the Birds-eye views. DeskBirds drew **7** end marks at Months and Weeks, and the phone world drew **2** under With you at Months and Weeks.
- *Mutations* (`CU_MUTATE=all`, new build): each turned its own lock red and no other. `capstep`→CU-1 (one caption 12px right), `capleft`→CU-1 (captions left of the today line), `overlap`→CU-2, `endtick`→CU-3a (a 2×22 mark in the track), `clip`→CU-4, `tall`→CU-5 (grid +337.9px), `disc`→CU-6c.

Ledgers: `ledger/` (baseline-*, green-*, mut-*). Shots: `shots/` (green card, hover, empty; baseline page; Birds-eye).

## Deferred, by name

- **Desktop Birds-eye world v1's own locks (a045e2388, `deskBirdsWorld.measure.ts`) are not on the dev line.** If they come over, any check that expects `data-dbw="tick"` must flip.
- **The old `qc150*`/`qc151` Birds-eye measures** still target `QcBirds150`. That view draws no end mark and was not touched.
- **Revise & Resubmit with a send-by date** is with the writer, but it is not a requested partial or full. It is left out of Coming up because the prompt gives no words for it.
- Not merged to main. Prod untouched.
