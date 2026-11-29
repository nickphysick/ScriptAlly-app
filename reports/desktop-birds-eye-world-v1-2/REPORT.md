# Desktop Birds-eye world v1.2 — names in the bars, bar-only clicks, smooth zoom, faded marks, final wording

Ref: `design-refs/desktop-birds-eye-world-v6.html`, sha256 `4477a385aaab142199870b4b82539a3b7c1a2b4306e50c36cc76b5cf6fa701d6` (verified; recorded in `design-refs/.refhashes.json`).
Branch: `desktop-birds-eye-world-v1-2`, cut from the **dev line** `dev/…-dbw1-sbl1-dcu1-dbw11` (`317af9fe2`), which already carried v1.1. Pushed, NOT merged to main.
Dev: https://scriptally-dev.web.app, from `dev/…-dbw11-dwy1-dbw12` (v1.2 merged onto the line dev was serving when I came to deploy, Dashboard "With you" v1, `index-FbxWg2x8.js` from `69fc86a4e`). **Dev now serves `index-Cnq3rAdh.js`, release stamp `cf145d510`** (the pushed tip of `dev/…-dwy1-dbw12`, built from a clean checkout of it, deployed only while dev still served `index-FbxWg2x8.js`).

## False premises first

1. **The hawk line "{n} agents are past their reply date. A nudge might help some of them." is not in the code.** It exists only in the v3 ref. The hawk's lines are the phone's `tips()` (lib/birdsWorld), which have no such line. So there was nothing to change, and I did not add the v6 ref's "Consider nudging" line: that would be a new line on the phone too, and the brief says nothing else in the wording changes. **Your call:** add it to `tips()` (phone and desktop), or leave it.
2. **The figure "No reply date" → "No reply date set" has no old string to change.** No figure is drawn for an undated query: `hasFig` is past-date, offer and closed only. "No reply date set" appears in the peek, the cursor line and the heading instead.
3. **The colour key's "A pass came in" exists only on the desktop.** The phone's key has no pass row, so "Agent passed" is desktop-only; I did not add a row to the phone's key, since its layout is out of scope.
4. **The phone's offer figure is "Offer", not "Offer in".** The phone draws no figures at all since v3, and its `num()` "Offer" is read by nothing on screen, so I left it. The desktop's `dbFigure` was the only "Offer in"; it is now "Offer received".
5. **Two of the three cursor-line strings have no phone equivalent.** The phone has no cursor-date line; `dayState` is the desktop's (lib/birdsWorld). The phone's scrubber words ("Waiting", "To send") are not in the table and are unchanged.
6. **The group heading is a shared id.** "No reply date yet" is the group's id (`BW_GROUPS`, its fold key) and the phone Today "My queries" card's row name. I changed only the heading's words (`groupLabel` → "No reply date set"), which both Birds-eyes read. The id stays, so saved folds keep working and the My queries card keeps "No reply date yet". This needed no STOP, because the shared constant itself is unchanged.
7. **Dev moved during the work.** At recon dev served my v1.1 merge (`317af9fe2`); by deploy time it served Dashboard "With you" v1 (`69fc86a4e`, `index-FbxWg2x8.js`). I merged v1.2 onto that, re-gated and re-measured (below).
8. **The ref keeps names inside the left edge only.** The brief wants every visible name inside the card's visible area after a pan. The first rendered run found three names up to 34px past the RIGHT edge (bars running off the right) and two stage dates cut by it at 1280. I added the right edge to both rules (`dbNameAt(a, b, w, l, r)`; `place` pads from both edges).

## Phase 1 — names in the bars, no name column · `45e73b30c`

Files: `src/lib/deskBirds.ts` (`DB_NAMED` 21, `DB_TWO` 40, `dbNamed`, `dbTwoLine`, `dbNameAt`, `dbUnder`; every level's `nw` 0), `src/components/queries/centre/DeskBirds.tsx` (the bar drawing, the name span, `place`), `deskBirds.css` (`.dbw-inm`, `.dbw-bar.two`, `.under`; the name column's rules deleted), `src/lib/deskBirds.test.ts`, the ref and its hash.
Follow-up fix (measured): `189aaffca` — names and stage words kept inside the right edge too.

| Measured (rendered, emulator harness, 88 queries) | 1440 × 900 | 1280 × 800 |
|---|---|---|
| V12-2 no name column at fit / one line / two lines: each row's first child is its track, 0px from the scroller's left (40 rows) | 0 / 0 / 0 px | 0 / 0 / 0 px |
| V12-4 one-line zoom reached (z, bar, row) | 1.6, 24px, 35px | 1.6, 24px, 35px |
| V12-4 every visible row shows its name, inside or within 20px beside its bar | all | all |
| V12-5 two-line zoom reached | 4.1, 41px, 56px | 4.1, 41px, 56px |
| V12-5 every visible name two lines with the agency; stage labels shown / clipped | all; 23 bars, 0 clipped | all; 20 bars, 0 clipped |
| V12-6 pan 300px (scrollLeft), every visible name inside the card's visible area | 2177 → 1877, all inside | 1820 → 1520, all inside |
| V12-7 marks under a name: count, opacity / marks clear of names (open rows): count, opacity | 23 at 0.14 / 53 at 1 | 24 at 0.14 / 53 at 1 |

Red-before: `DBW_MUTATE=namecol` puts a 250px sticky name column back in every row. V12-2 goes red at fit, one line and two lines: every track sits 250px in (`red-before-namecol-fit-1440.png`; ledger `ledger/1440.mut-namecol.json`). The mutation is only in the spec, so there is nothing to restore in the code.

Screens: `fit-1440.png`, `one-line-1440.png`, `two-line-1440.png` and `faded-mark-1440.png` (Clara Beaumont's name sits before the bar, and the materials mark under it is at 0.14). The 1280 set is the same; before: `before/v1-months-1440.png`, `before/v1-weeks-1440.png` (v1's name column), `before/v11-birds-*.png`.

## Phase 2 — only bars open a query, the background drags · `a7c33df24`

Files: `DeskBirds.tsx` (`DBW_BARPART`, one world click handler, hover tint, 4px drag, background-only double-click), `deskBirds.css` (pointer on bar parts, grabbing while dragging, the tint), `src/lib/deskBirds.test.ts`.
⚠️ This commit added a second `.dbw-bar` rule, which `qcCentre.test`'s one-rule-per-selector lock caught only at the full-suite run. It was folded into the base rule in `189aaffca`; Phase 2 and Phase 3's commits carry that one red.

| Measured | 1440 | 1280 |
|---|---|---|
| V12-8 cursor: stage segment / in-bar name / row background | pointer / pointer / grab | pointer / pointer / grab |
| V12-8 click on the row background → peek | none | none |
| V12-8 click on a stage segment → peek for that row, "Open query card" | opens | opens |
| V12-8 click on the background with the peek open | closes | closes |
| V12-8 drag from a bar (96px left, 32px up): pan, opens anything? | 96 / 32px, cursor grabbing, nothing opens | same |
| V12-11 tooltip over the still-to-come part | "Mon 30 Nov: Waiting, they reply by 1 Dec … Click to open" | same |

Screens: `peek-1440.png`, `mid-drag-1440.png` (1280 the same); before: `before/v11-peek-1440.png`.

## Phase 3 — one smooth zoom replaces All / Months / Weeks · `d44b2bc77`

Files: `src/lib/deskBirds.ts` (`dbScale(rows, zoom, width)`, `dbZoomMax`, `dbSizes`, `zoomToSlider` / `sliderToZoom`, `keepDayAt`, `dbRuler(s, nowMs)`; `DB_LEVELS` deleted), `DeskBirds.tsx` (the zoom state and its anchor, wheel / pinch / gesture events, keys, − [slider] +, "See it all", the hint), `deskBirds.css`, `src/lib/shortcuts.ts` (`qcZoomIn` + =, `qcZoomOut` −, `qcZoomFit` 0), `src/lib/deskBirds.test.ts`.

| Measured | 1440 | 1280 |
|---|---|---|
| V12-3 fit all: bars / row pitch / scrollWidth vs clientWidth | 16 / 24 / 976 = 976 | 16 / 24 / 816 = 816 |
| Most zoom (about 32 days across) | ×13.31 | ×13.31 |
| V12-9 Ctrl + scroll at 40%: zoom, day under the cursor before → after | 1 → 6.05, −194.83 → −194.71 | 1 → 6.05, −194.79 → −194.81 |
| V12-9 Ctrl + scroll at 80% | 6.05 → 13.31, −166.51 → −166.51 | 6.05 → 13.31, −166.59 → −166.57 |
| V12-10 "See it all": hidden at fit, shown zoomed; centre offset, bottom gap; click → zoom | hidden / shown; 0px, 18px; → 1 | same |
| V12-10 band: zoom control, no levels, one line, overflow | yes, 0 levels, 1 line, 0 | same |
| DBW-13 "=" twice keeps the day at 72% (±1 day); DBW-7 rows and bars grow | ✓ | ✓ |
| DBW-6 "Today →" when today is scrolled out, zoomed in; it brings today back | ✓ | ✓ |
| DBW-8 200% zoom (960 × 540): band overflow 0, nothing clipped | ✓ | — |

## Phase 4 — the final wording, phone and desktop · `d91009745`

Files: `src/lib/birdsWorld.ts` (`groupLabel`, new `aheadLead`, `num`, `dayState`), `src/components/phone/birds/drawWorld.ts` (calls `aheadLead`), `src/lib/deskBirds.ts` (`dbFigure`), `DeskBirds.tsx` (calls `aheadLead`; the peek's undated step; the key), the unit tests, and `tests/e2e/phoneBirdsWorld.measure.ts` (BW-32 / BW-26 read the new heading).

| Where | Now (desktop, rendered) | Phone |
|---|---|---|
| Group heading | "No reply date set" (6) | "No reply date set" (rendered, V12-12) |
| In the bar ahead of today | "They reply by 7 Jan" | `aheadLead` (unit-locked); the harness has no in-bar ahead words on screen at any phone level, so this is not seen rendered on the phone |
| Figures | "8 wks over", "6 wks over", "3 wks over", "2 wks over", "Offer received" | no figures on the phone |
| Cursor line | "Waiting, they reply by 1 Dec"; "Waiting, no reply date set"; "Send by …" (unit) | no cursor line |
| Peek, undated | "No reply date set" | — |
| Colour key | "Agent passed" | no pass row |
| Hawk | unchanged (false premise 1) | unchanged |

V12-11 and V12-12: none of the old words appear anywhere in the desktop sheet's text, tooltips, peek, key, hawk lines, figures and in-bar words, nor in the phone world's text. The unit lock reads the code of lib/birdsWorld, DeskBirds and drawWorld for the old strings.

**Uses outside Birds-eye that I found (not changed; not the same constant):**
- "No reply date yet": the phone Today **My queries** card's row (the group's id, `MyQueriesCard.tsx`); the List's peek line (`lib/qc138.ts`, its own literal).
- "Reply by": the phone's no-date sheet ("Reply by **date**") and its toast ("Saved. Reply by …"), which sit in Birds-eye but are not in the table; journeys (`SentJourney`), the List (`qc1511`), To-do (`todoBuckets`), the Dashboard feed (`dashF1Feed`), the stand card.
- "days past …": "days past expected" / "past its date" in To-do, `cardC`, `nextUp`, `qc1511`, the query card footer — other words, other surfaces.
- "No reply date": the List, the thread, the agent card, the query card footer (each its own literal).
- "No reply date given": `lib/journeyBars.ts`.
- "Waiting, no reply date": the retired v150 timeline's group label (`lib/qc150.ts`) and smart172 comments.

## Not done / for you
- **The hawk's "Consider nudging" line** (false premise 1).
- **Figures can be cut by the card's right edge.** A figure sits after its bar, so when today is near the card's right edge at a one-line zoom it reads "Offer re…" until you pan (`one-line-1440.png`). The brief has no rule for figures at the edge; the names and stage words now keep inside it.
- **The hint** "Drag anywhere to move · pinch or Ctrl + scroll to zoom" is the ref's; it is not in the brief. It shows bottom right for 4.5s on each visit (hidden at a card under 600px). Say if you want it gone.
- **+ / − keep the day that is at 72%** (the brief's words); the ref put TODAY at 72% on every press. They agree until you pan.

## Gates
- Baseline (`317af9fe2`): tsc 0; build clean; Vitest 993 files, 13,984 passed.
- v1.2 branch (`189aaffca`): tsc 0; build clean; Vitest 993 files, **14,001 passed, 0 failed**.
- Merge onto dev: tsc 0; build clean; Vitest 995 files, **14,018 passed, 0 failed**; rendered deskBirdsV12 (1440 65 / 0 red, 1280 65 / 0, phone 3 / 0), deskBirdsWorld and deskBirdsFit green; the phone's own locks (phoneBirdsWorld, pixel): 96 readings, BW-32 and BW-26 green on the new wording, **one red, BW-6 (the phone's Weeks ruler marks), which is red the same way on the dev line without v1.2 (`69fc86a4e`)**, so it predates this work.
- One spec fix found on the merge: at 1280 the peek's own "bring the whole sheet on screen" scrolled the page under the test's stored drag points; V12-8 now brings the sheet on screen before reading its points.
- Rendered on the v1.2 branch: deskBirdsV12 (1440: 65 readings, 0 red; 1280: 65, 0; phone: 3, 0), deskBirdsWorld (5 tests) and deskBirdsFit (2), 11 passed.

Ledgers: `ledger/1440.json`, `ledger/1280.json`, `ledger/phone.json`, `ledger/1440.mut-namecol.json`, `ledger/world-*.json`, `ledger/fit-*.json`. Shots from the v1 / v1.1 specs re-run on v1.2: `after-world/`.

## Deploy
- Dev line: `dev/bew33-clr13-qc1722-pqs1-qc1723-bfl1-nav1-qc1724-ta1-pol1-tnd1-qc1725-pol11-tnd2-dbw1-sbl1-dcu1-dbw11-dwy1-dbw12` at `cf145d510` (the merge `be8007377`, then the V12-8 spec fix `74c53d0aa`). Pushed.
- Hosting only (`firebase deploy --only hosting --config firebase.dev.json --project scriptally-dev`), from a clean scratch checkout of the pushed tip, guarded on the served hash. Served afterwards: `index-Cnq3rAdh.js`, `release:"cf145d510"`.
- The rendered locks ran on `be8007377` + the spec fix. The deployed tip's app code is identical to that; only the spec file differs.
- Not merged to main. Never prod.

