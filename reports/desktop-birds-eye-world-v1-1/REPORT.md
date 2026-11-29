# Desktop Birds-eye world v1.1: Birds-eye takes the list's place, not the full width

Branch `desktop-birds-eye-world-v1-1`, cut from `desktop-birds-eye-world-v1` (a045e2388). Pushed, **not merged**. Desktop only; the phone is untouched.

**Dev:** https://scriptally-dev.web.app serves `index-ChNzKViT.js`, built from `dev/bew33-clr13-qc1722-pqs1-qc1723-bfl1-nav1-qc1724-ta1-pol1-tnd1-qc1725-pol11-tnd2-dbw1-sbl1-dcu1-dbw11` (317af9fe2). That is this branch merged onto the line dev served: `…-dbw1-sbl1-dcu1`, `index--RWz_Uec.js`, which a clean build of 3f58023d0 reproduced exactly.
- The merge auto-combined DeskBirds with Dashboard "Coming up" v1, which removed the reply-date tick at Nick's ruling.
- On the merge: tsc 0; 140 touched test files (1422 tests) green; FIT and DBW e2e 8/8 green.

## False premises

1. **The full width was not an accident; it was v1's own decision.** v1 hid the filter panel and collapsed the page grid to one column, because Birds-eye had its own filter in the band. v1.1 reverses that, as asked.
2. **Two more things outside the card moved on the toggle, beyond the full-width wrapper:**
   - **The toolbar widened with it.** It sits in the same column, so it went from 408 to 112 on the left.
   - **The page scrolled.** v1's arrival scrolled the page until the toolbar stuck: 287px at 1440 and 325px at 1280. That moved the header, toolbar and panel on screen.
3. **"Recon on the dev line" was measured on this branch's base build, which is identical in these components.** The dev bundle is v1 merged onto To-do nudge desk v2, whose changes are outside the Query Centre.
4. **At rest, the card cannot hold the peek or the recap at 1280 × 800.** The List's list starts 503px down, so only about 297px of the card is on screen. So the peek may rise over the band, and the replay first scrolls the page until the toolbar sticks. Without the replay or a peek, nothing scrolls the page.
5. **The panel's pin cannot be compared at the same scroll as a long list.** Birds-eye's page is shorter. I compared it where both views can reach: the scroll at which the toolbar sticks (223 at 1440, 239 at 1280).

## Why it escaped (recon, before the fix)

`src/components/queries/centre/deskBirds.css` had two page rules for `.qc151.qc153[data-view="birds"]`:
- `.qc153-cl { grid-template-columns: minmax(0, 1fr) }`
- `.qc153-railcol { display: none }`

Separately, `DeskBirds.tsx`'s height effect scrolled the page on arrival, and `QcPage151.tsx` hid the applied-filters row in Birds-eye.

| | List view: list card (left / right / top / width) | Birds-eye v1 card | Panel in Birds-eye v1 | Page scroll on toggle |
|---|---|---|---|---|
| 1440 × 900 | 408 / 1400 / 487.13 / 992 | 112 / 1400 / 196 (after a 287px page scroll) / 1288 | hidden | 287 |
| 1280 × 800 | 408 / 1240 / 502.69 / 832 | 112 / 1240 / 174 (after 325) / 1128 | hidden | 325 |

Other oracle numbers:
- Gap from the list card to the toolbar top: 76px.
- Page gutters: 112 on the left (sidebar 80 + 32); right edge 1400 at 1440 and 1240 at 1280.
- Panel: 112 → 380 (268 wide), top level with the toolbar, pinned at 192 once scrolled.

## The fix

**What changed:**
- The page rules are gone, so Birds-eye renders in the list column's own slot. Its card takes the list card's own 18px top margin.
- The applied-filters row shows in both views.
- **The filter panel drives Birds-eye.** `qcBeRows` in `Queries.tsx` is exactly the List's set, less the toolbar search, which still flies to a row.
- The band's filter icon, its menu and the "With you ✕" chip are removed.

**The page never scrolls on the toggle.** Instead:
- The sheet is sized to the room under the toolbar once the toolbar sticks (measured when it sticks).
- A wheel over the sheet scrolls the page first, until the toolbar sticks, then the world.
- At the world's top, a wheel up hands back to the page.

**Level switches:** the band's buttons put today at 72%. Ctrl/⌘ + scroll and double-click still keep the day under the cursor.

**Narrow card:** the band sheds as the card narrows, never wrapping:
1. The news pill's words go first; the dot and "Show me" stay.
2. Then the track logo.
3. Then "sent" and the back-to-today button. The "Today →" edge chip still brings today back.

**Inside the card:**
- At a narrow card the ruler was 4px wider than the track. Month labels that would overhang the end are now dropped, and the world clips sideways.
- The cursor chip stays inside the track.
- The peek keeps to the part of the card on screen.
- The replay brings the whole card on screen first.

**Copy:** the empty state now reads "No queries match these filters."

## Measurements (rendered, emulator harness: 88 queries; FIT 3/3 and DBW 6/6 green, final source)

| | 1440 × 900 | 1280 × 800 |
|---|---|---|
| FIT-1: Birds-eye card vs list card (l / r / top / w) | 408 / 1400 / 487.13 / 992 = **identical (0px)** | 408 / 1240 / 502.69 / 832 = **identical** |
| FIT-2: panel at rest / pinned (at the toolbar's stick) | 112–380 @ 411.13 / @ 192, identical in both views | 112–380 @ 426.69 / @ 192, identical |
| FIT-3: header, toolbar, list column; page scroll on toggle | identical; 0 → 0 | identical; 0 → 0 |
| FIT-4: band (with the news pill) | 56px, one line, overflow 0, nothing clipped, no filter icon | same |
| FIT-5: peek / recap inside the card and the viewport | yes / yes | yes / yes (the replay scrolled the page to fit) |
| FIT-6: the panel drives Birds-eye | List "88 in all" = Birds-eye 88; with "Offer to answer" picked, List "2 of 88" = Birds-eye 2 | same |
| All: bar / pitch / sideways scroll | 16 / 24 / none (976 = 976) | 16 / 24 / none (816 = 816; was 820) |
| Today line through a stuck heading | 0 gaps, two headings stuck | 0 gaps |
| Today after a level switch | 0.719 (Months), 0.720 (Weeks) | 0.720, 0.720 |
| 200% (960 × 540; card ≈ 512) | band overflow 0, nothing clipped (was 99px over) | |

**Red-before.** `DBW_MUTATE=fullwidth` puts back v1's two page rules. FIT-1 went red with `card l: birds 112 list 408`; the ledger is `ledger/fit-1440-fullwidth.json`. Restored, it is green.

**Screens:**
- After:
  - `list-{1440,1280}.png`, `birds-{1440,1280}.png`, `peek-*`, `recap-*`.
  - The world at each level: `world/{all,months,weeks,page}-*.png`, `world/cursor-1440.png`, `world/key-1440.png`, `world/zoom200.png`.
- Before (v1, full width): `reports/desktop-birds-eye-world-v1/page-{1440,1280}.png`.

## Gates

| Gate | Baseline (a045e2388) | Final |
|---|---|---|
| tsc (8 GB heap) | exit 0 | exit 0 |
| `vite build` | exit 0 | exit 0, no warnings |
| Vitest | 990 files passed, 1 skipped; 13,975 tests | Touched suites: 56 files, 576 tests, all passed. The reuse lock dropped `bwCounts`, which left with the band filter |

`git diff --name-only HEAD` before the gates named exactly the files below.

## Commit and files

Files changed:
- `src/components/Queries.tsx`
- `src/components/queries/centre/DeskBirds.tsx`
- `src/components/queries/centre/deskBirds.css`
- `src/components/queries/centre/QcPage151.tsx`
- `src/lib/deskBirds.ts`
- `src/lib/deskBirds.test.ts`
- `tests/e2e/deskBirdsWorld.measure.ts`: DBW-0 open groups, DBW-10 wheel-then-page, DBW-12 without the band filter, DBW-13 today at 72%
- `tests/e2e/deskBirdsFit.measure.ts` (new)
- `docs/decisions/query-centre.md`
- This report

## Not done, or for Nick

- **Closed now shows only when the panel shows closed queries**, since the panel drives Birds-eye. v1 opened the Closed group on arrival.
- **On a short screen the card runs below the window at rest.** That is because the list's slot starts low (487 / 503px). Wheeling over the card brings it fully on screen.
- **The 200% band drops "sent" and the back-to-today button.** If you'd rather drop something else first, it's a one-line CSS change.
