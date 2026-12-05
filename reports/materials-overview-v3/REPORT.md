# Materials overview v3 — report

Ref: `design-refs/materials-overview-v3.html`, SHA256 `3ce91b89c28a20867f0a7f30688e78cfab4c03e0164909308b6c9f24397e724b` (checked before Phase 1 and committed with it). Desktop only (768px and up). Branch `materials-overview-v3`, pushed, **NOT merged**.

## 1. False premises

1. **The six image files are not there under the names given.** Five were found under other names, matched by eye against the ref's embedded copies:

   | Named file | Found as |
   |---|---|
   | make_querying_simple | public/images/make-querying-simple.png |
   | Pro_plan | public/images/tier-pro.png |
   | the_scout_binoculars | public/images/binocular-hawk.webp |
   | quick_actions | public/images/qa/quill.webp |
   | manuscripts_header | public/images/packages/packages-hero-boxes.png |

   `closed_queries_on_hover` exists nowhere: not in the repo, not in ~/Desktop, not in ~/Downloads. It is the ref's embedded copy, saved as `public/images/closed_queries_on_hover.webp` (WebP, because the embedded copy is WebP; 54,760 bytes).
2. **"Each tile count equals its destination page's number" cannot hold for two tiles.**
   - Synopsis goes to /manuscripts (as in the ref). That page shows the pitch's *synopsis text field*, not the synopsis documents the tile counts. For Everyday the tile says 1 while /manuscripts says "No synopsis yet."
   - Also sends goes to Packages, which shows no figure for extras.
   - Those two are measured against step 3's own boxes instead. The other four are measured against the rail panel's tallies, the app's figure for those pages. See question 1.
3. **CLAUDE.md says "direct-to-main only, no branches"**, while the prompt (and this run of builds) uses a pushed, unmerged branch on a dev line. I followed the prompt; main is untouched.
4. **The ref's Day one shows Versions 1.** The Day one fixture (DB60 Pre-query) has no versions, so the page says "None yet". Counts are data, never the ref's figures.
5. **Everyday's latest query records no materials**, so its step 5 card has no rows (v2's open "chipless" question). Busy's latest shows a Version row, and Day one shows the fixed Example's four rows. The row checks therefore run with real values in Busy and Day one.
6. **The reduced-motion rule "no transform other than the three mirrors"** has one more, inherited exception: v2's step 3 outline label (`.mov-brk2-t`) is centred with a static `translateX(-50%)`. That is layout, not motion, and step 3 is do-not-touch. The still check allows it by name.

## 2. Dev line, branch, commits, bundle

- Cut from `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2-ncp1` @ `c0701d69c`. That was the line dev served (`index-7b4EQl7d.js`), and it holds all of v2's code commits.
- Branch `materials-overview-v3` (worktree /Users/nickphysick/ScriptAlly-mov3):

  | Commit | What |
  |---|---|
  | `4aa4effab` | Phase 1: the summary tiles, and the slim bar (with the ref) |
  | `214adc342` | Phase 2: the context banner is gone |
  | `584bec34e` | Phase 3: step 1 on one row |
  | `46daeadfc` | Phase 4: step 5 rebuilt as one row |
  | `b67ee9903` | Phase 5: stand-in drawings, navigator hidden over the tiles |
  | (measure commit) | the v3 measurements, shots, this report, the decisions section |

- While this ran, dev moved on: it served `index-CZ424p0g.js` from `…-ncp1-tw1-vv8` @ `1f30c26ca` (To-do welcome v1 plus Versions v8, deployed by those sessions). So v3 was merged onto that line as a new branch: `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2-ncp1-tw1-vv8-mov3` @ `2880f51f4`.
  - The merge was clean. ArtSlot.tsx carries both sides.
  - On the merged tree: tsc 0, build clean, the materials, artSlots and versions specs green (105).
- **Dev now serves `index-CeCA9TYS.js`**, built from a clean detached checkout of the pushed `2880f51f4` (hosting only, scriptally-dev). The served hash was checked before (CZ424p0g) and after.
- The emulator measurements above ran on `materials-overview-v3` itself, before the merge; they were not re-run on the merged line.
- Deployed-dev check with a real dev account: pending. The browser pane was signed out of dev, and the sign-in is Nick's.

## 3. Baseline vs final

| Gate | Baseline (c0701d69c) | Final |
|---|---|---|
| tsc | 0 errors (needs `NODE_OPTIONS=--max-old-space-size=8192`; it OOMs without) | 0 errors |
| build | clean, chunk-size note only | clean, chunk-size note only |
| Vitest | 9 failed / 14431 passed / 3 skipped, in 7 files: todoNudgeClosePhase6, todoJourneys11 (timeout), domain D1/D2, chartFirstPoint CFP11-4, statusMarksV3Sources SM3-8, stageColours ×2, marketingLinks support address | 1 failed / 14449 passed / 3 skipped: todoNudgeClosePhase6 only (in the baseline list); the other baseline reds passed this run (several are load-sensitive source scans) |
| materialsOverview.measure.ts (emulator) | v2's 15 tests | 32 passed, exit 0 |

## 4. Recon answers

1. The ref is present and its SHA matches.
2. Dev served the ncp1 line, which holds v2.
3. v2's files are:
   - MaterialsOverviewPage.tsx and materialsOverview.css
   - lib/materialsOverview.ts and its test
   - the smoke test
   - materialsOverview.measure.ts and movEmu.mjs
   - six `materials-step-*` slots in ArtSlot.tsx
4. Count sources (all from `selectMaterialsOverview`):

   | Tile | Source |
   |---|---|
   | Versions | live versions |
   | Query letters | live letters |
   | Comparable titles | the manuscript's comps |
   | Synopsis | live SYNOPSIS materials |
   | Also sends | the manuscript's named extras |
   | Packages | live packages |

5. Images: see section 1.
6. The banner's dismissal lived only in localStorage (`sa.materialsOverview.whyHidden.<uid>`, with an Undo toast). Nothing was in Firestore. The keys are left behind and unread.

## 5. Measurements

### Environment

- All numbers below come from the emulator (`npm run e2e:emu`, project demo-scriptally, harness account).
- Deployed dev, with the browser pane's own signed-in dev account, is reported separately at the end.
- Full log lines: `measure-readings.txt`.

### Sizes and states

1512×982, 1440×900 and 1280×800, each in Day one, Everyday and Busy. Busy is written by `movEmu.mjs busy` and removed in the same run.

### Results

Each check passed in every size and state, and each planted break was caught.

| Check | Result | Planted break caught |
|---|---|---|
| T1: tile row 30px below the header | 30.00px in all 9 | `top: 6px` → "36.00px" |
| T2: one height per row | 1 row at 1512/1440, 2 rows at 1280; equal | `align-self:start` → 143.84 vs 125.84 |
| T3: no tile text cut, wrapped, out of its tile or overlapping | clean in all 9. Also clean with "88" planted in every count, the "Comparable titles" inset made a count too | cut "Versions" 86 in 30; "Query letters" wrapped to 43.69px; comps inset over the letters count |
| T4: slim bar figures = tiles | equal | bar says 7, tile 3 |
| Counts vs destination | Day one 0/0/0/0/0/0; Everyday V3 L3 C0 S1 A1 P3; Busy V7 L3 C0 S1 A1 P7. All equal to rail tallies (V/L/C/P) and step 3 boxes (S/A) | (covered by T4) |
| Navigator and slim bar over the tiles | at 1512/1440/1280: 1px of tiles in view → bar hidden (opacity 0), navigator opacity 0 and `pointer-events: none`; tiles gone → both 1 | bar and navigator forced on → seen |
| Navigator covers nothing once shown | M5 clean at every step, all three widths | navigator moved in 40px → "covers content by 26px" |
| S1: step 1 one row | at 1512/1440/1280: drawing, heading, card side by side, sharing a row, no overlap | single column → "not side by side" |
| S5: step 5 rows, drawing and values | no overlap (M3), every value inside its row and uncut | drawing pulled 220px left → "mov-q5-m × mov-pn-art"; agent name cut → "S5 cut" |
| Mirrors | Versions, What goes with it and Packages are `matrix(-1,0,0,1,0,0)`; the other three are `none` | sample mirrored and versions un-mirrored → both named |
| Reduced motion | clean in all 3 states (no opacity 0, no transform but the mirrors and `.mov-brk2-t`); tile counts final at once | a hidden card → seen |
| No IntersectionObserver | clean | — |
| Motion on: step 5 final | 2162ms (Day one), 1706ms (Everyday), 1696ms (Busy); every panel ≤3s; played-through page = still state | 3.5s delay → caught |

Two notes on those results:

- **Tiles' counts with motion on:** final by the time the page had settled (≤11ms after the poll began). This proves "final within 3s"; it does not time the count-up itself.
- **The v2 checks still pass in all 9:** M1 wires, M2 trunk, M3 clip/overlap, M4 targets ≥24×24, M5 navigator, MOV-NAV and MOV-N. The navigator test now scrolls past the tiles first, because the navigator is out of reach while they show.

### Screenshots (`shots/`, all emulator)

- Day one, Everyday and Busy at 1512:
  - `tiles-<state>-1512.png` (the top)
  - `<state>-1512-step1-vp.png`
  - `<state>-1512-step5-vp.png`
- 1440: `tiles-<state>-1440.png`.
- Everyday at 1280: `everyday-1280-top-vp.png`, `everyday-1280-step1-vp.png`, `everyday-1280-step5-vp.png`.
- Everyday at 900: `everyday-900-top-vp.png`, `everyday-900-step5-vp.png`.
- The slim bar: `slimbar-1512.png`.
- Step 5 frame sequence (motion on): `frames/s5-*.png`, at 23, 316, 612, 916, 1320, 1826 and 2614ms after it starts. Step 2's are `frames/s2-*.png`.
- The rail panel: `rail-panel-1512.png`.

## 6. Colours and sizes taken from the ref (no app token)

### Colours

| Value | Use |
|---|---|
| `#a2978a` | the "None yet" grey and a zero tile's icon |
| `#f6f1e8` | the Comparable titles inset's ground |
| `#e3dbcf` | the inset's edge |
| `#cfc5b7` | the dashed edge of a zero tile (already used in v2) |
| `#dcd2c3` | step 5's row rules |
| `#b9ab93` | the Example card's dashed outline |
| `rgba(244,238,229,.94)` | the Example card's ground |
| `rgba(28,19,15,.18)` | the drawings' drop shadow (`0 14px 12px`) |

The slim bar's icons use the app's peach (`--mov-peach` #e7a184), not the ref's `#e0a38f`.

### Sizes

| What | Size |
|---|---|
| Tiles | count 64px, name 19px, icon 44px |
| Inset | count 38px, name 15px, icon 28px |
| Tile row gap / bottom margin | 16px / 40px |
| Tile grid | 1fr 1.9fr 1fr 1fr 1fr; three columns ≤1400px, two ≤900px |
| Gap under the header | 30px (overrides the shared header's 48px on this page only) |
| Slim bar | 50px tall, sticky at 12px; names drop ≤1320px, the bar ≤900px |
| Step 1 columns | 250 / 270 / 1fr; 200 / 230 ≤1400px; one column ≤1100px |
| Drawings | 250px tall; step 1 210px; the step 5 card 250px wide, 190px ≤1400px |
| Step 5 | count 76px (60px ≤1400px); rows 44px, label column 92px |

## 7. Open questions for Nick (with recommendations)

1. **Synopsis tile destination.** It goes to /manuscripts (the ref's choice), but that page's "Synopsis" is the pitch text field, so a writer with a one-page synopsis document sees "1" on the tile and "No synopsis yet" on arrival. *Recommend:* point the tile (and step 3's Synopsis box) at wherever synopsis documents are managed, or have the Manuscripts page list them. Also decide whether Also sends needs a page that shows its figure.
2. **The slim bar covers the step number after a navigator jump.** Jumps land a step 60px below the stage top (the ref's offset). The sticky bar occupies 12–62px there, so 38px of the step's number sits under the bar (measured at 1280). *Recommend:* jump to 60px + the bar's height while the bar shows (about 122px).
3. **Tiles at ≤900px leave holes.** The ref's two-column grid puts the wide Query letters tile on its own row, leaving a gap beside Versions and one at the end (`everyday-900-top-vp.png`). *Recommend:* `grid-auto-flow: dense` on the tile row at ≤900px. It is a one-line change, but it departs from the ref, so it waits for your word.
4. **`closed_queries_on_hover` as WebP.** The app's other drawings are mostly PNG. *Recommend:* keep the WebP, or send the PNG and I will swap the path. No other change needed.
5. **A loading flash.** While collections are still arriving under heavy load (five browsers at once), step 5 can briefly show Day one's Example and the bar a 0 before the real figures land. Seen once, in a scratch screenshot, and not traced; the likely cause is that the page's skeleton gate releases before every collection is in (v2's gate, unchanged here). *Recommend:* trace it, then gate the skeleton on queries and packages too, in a separate pass.

## 8. Deferred, with owners

| Item | Owner |
|---|---|
| The commissioned drawings for the six slots. They drop in through each brief's `src` with no other change. | Nick (art) |
| Questions 1–3 and 5 above | Nick to rule; Claude to build |
| The left-behind `sa.materialsOverview.whyHidden.<uid>` localStorage keys. Harmless and unread; clear them in a later tidy if wanted. | Claude, on request |
| Merge to main | Nick |
| Prod | Nick only |
