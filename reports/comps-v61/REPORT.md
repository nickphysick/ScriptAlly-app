# Comparable titles v61 — tighter: no page header, no podium, smaller type, 160 margins, a slim Scout (7 Dec)

Branch `comps-v61` (worktree removed at the end), cut from the line dev served: `dev/line-…-qlv9-pk64-cv57` @ 2e8fde30b,
bundle `index-BXI2dLIA.js`. Reference `design-refs/comps-v61/comparable-titles-v61.html` (SHA-256 f020b548…c4b193, matched).
Step 0's recon is in `step0/STEP0.md`. The decisions are in docs/decisions/comps.md ("Comparable titles v61").

## False premises found
1. **The brief takes it that the explainer card can carry two buttons under its text and no close cross.** `ExplainerCard`
   had no slot for actions and always drew a cross named "Close". It now takes four opt-in props that default to today's
   behaviour (`actions`, `closeLabel`, `onClose: null`, `className`). Query letters, Versions and Packages pass none, and P3 proves
   their pixels unchanged. Reopening a closed card needed `openExplainer` in lib/explainerCard.
2. **"160 margins" cannot be 160 at every width.** At 1100 the sheet is too narrow, so the margins are `clamp(24px, 12.4vw, 160px)`:
   160 at 1680, 1440 and 1288, and 136 at 1100. P2 asserts both.
3. **Query letters and Versions are not pixel-stable between two shots of the same build across the whole window.** The
   rail moved 41px between runs, and in one run the beta banner's text row differed. Both are shell. P3 compares the
   sheet only: x ≥ 80 (right of the rail) and y ≥ 42 (under the banner).
4. **A letter-spacing change cannot redden P3.** The Materials header's `letter-spacing: 0 !important` outranks it, so the
   first P3 mutation changed no pixel and P3 was unproved. The mutation is now a 1px transform on the title and the
   explainer heading.

## Gates (tsc with an 8 GB heap; `vite build`; full Vitest)
| | tsc | build | Vitest |
|---|---|---|---|
| Baseline (2e8fde30b, before any edit) | exit 0 | exit 0, chunk-size note only | 1 failed \| 1055 passed (1056 files); 1 failed \| 14640 passed \| 3 skipped (14644) |
| Final (ae2c90a9d, clean tree) | exit 0 | exit 0, no error or warning | 1 failed \| 1055 passed (1056 files); 1 failed \| 14645 passed \| 3 skipped (14649) |

The one red both times is the known `src/lib/todoNudgeClosePhase6.test.ts › Phase 6 › Analytics reads the derived tasks…`.
No worse than baseline.

## Commits
| Hash | What | Paths |
|---|---|---|
| a8d224059 | Step 0: the reference | design-refs/comps-v61/comparable-titles-v61.html |
| 3743f3c8a | Step 0: QL and Versions shot before the build | tests/e2e/comps61.step0.measure.ts, tests/e2e/comps61Shots.ts, reports/comps-v61/step0/ |
| 30f9844dc | Phase 1: no header; the opening card; the slim closed row; 160 margins; a slimmer notice | ComparableTitlesPage.tsx, comps57/comps57.css, comps57/comps57.test.tsx, comps57/compsCopy57.ts, materials/ExplainerCard.tsx, materialsPageSmoke.test.tsx, lib/explainerCard.ts |
| 3de83459d | Phase 2: smaller cards, serif except two places, dashed ring, dashed add tile | ComparableTitlesPage.tsx, comps57/CompCard57.tsx, comps57/CompsLibrary57.tsx, comps57/comps57.css, comps57/comps57.test.tsx, comps57/marks57.tsx, materialsPageSmoke.test.tsx |
| 0de8e6850 | Phase 3: no podium; the slim Scout, example behind a link | ComparableTitlesPage.tsx, comps57/CompsScout61.tsx (new), comps57/CompsPodium57.tsx (deleted), comps57/CompsScout57.tsx (deleted), comps57/comps57.css, comps57/comps57.test.tsx, materialsPageSmoke.test.tsx |
| dc1e45f88 | Phase 4: day one opens with the same card over the steps | ComparableTitlesPage.tsx, comps57/compsCopy57.ts, materialsPageSmoke.test.tsx |
| 4b3a103de | Phase 3 fix: the Scout example's inner card is aria-hidden (P9 found its children in the tree), plus P8's unit half | comps57/CompsScout61.tsx, comps57/comps57.test.tsx |
| ae2c90a9d | Phase 5: P1–P12 measured and proved | tests/e2e/comps61.measure.ts, comps61Mutate.mjs, comps61Shots.ts, seedComps46.mjs, comps57.measure.ts, comps57Mutate.mjs, RETIRED-comps-v61.md, docs/decisions/comps.md, reports/comps-v61/readings*.json, prove-P5-P8-console.txt, shots/ |

(Source paths are under src/components/manuscripts/ unless named otherwise.)

## Locks: P1–P12, each green and proved red-before
Every lock ran at 1680, 1440, 1288 and 1100 (900 high) on the emulator (`npm run e2e:emu`). With `CP61_PROVE=1`, each lock runs
a second time with its mutation from `tests/e2e/comps61Mutate.mjs`, and that run must go red.

| Lock | What it holds | Mutation that reddened it | Result | Proved |
|---|---|---|---|---|
| P1 | No page header, no podium; first under the tabs: the card (open), the slim row (closed), day one's card with no close, then the steps | the Materials header put back | green ×4 | ×4 |
| P2 | Card, notice, library and Scout edges 160 from the sheet (136 at 1100) | margins back at 96 | green ×4 | ×4 |
| P3 | Query letters and Versions pixel-identical to Step 0 (top and foot of each scroller), sheet only | 1px transform on their title and explainer heading | green ×4 | ×4 (QL reddens; Versions has no `.ql5p` header for the selector to reach) |
| P4 | Typewriter only on the opening heading and "The Scout"; serif on group heading, card title, ring number and panel title; 22 / 18 / 16 | a card title back in the typewriter | green ×4 | ×4 |
| P5 | Exactly one filled navy button in the top 600px: open, closed, day one | "How it works" filled navy | green ×4 | ×4 |
| P6 | The slim line for 14, 1 and none sent; the link reopens; both states survive a reload | the explainer's localStorage write dropped | green ×4 | ×4 |
| P7 | Opaque white cards; a needs-details card has the dashed ring and dash, no "0 of 10", no shares line; a checked card keeps both | cards back to 70% white | green ×4 | ×4 |
| P8 | The dashed tile ends the last group, opens the add drawer, is absent when nothing matches | the tile hidden | green ×4 | ×4 |
| P9 | The Scout is one row; the example opens and closes from its link; nothing in it is a Tab stop, a tree node or clickable; "Tell me when it's ready" works and undoes | the example's role, name and pointer guard removed | green ×4 | ×4 |
| P10 | No sideways overflow or clipped text: example open, card closed, panel open | the example's title truncated | green ×4 | ×4 |
| P11 | Every clickable thing at least 24 × 24 | the text links shrunk to 10px, no min-height | green ×4 | ×4 |
| P12 | v57's spec re-pointed (`comps57.measure.ts`: N2–N6, N8, N11) | v57's own mutations (`CP57_PROVE=1`) | green ×4, 144 readings | N2, N3, N4, N5, N6, N8, N11 ×4 |

**Final unmutated run:** 280 readings, 0 fails (`readings.json`).
**Proof files:**
- `readings-prove-P1-P2-P3-P4.json`. P3 is unproved in this file because it predates the fix; it is superseded by `readings-prove-P3.json`.
- `readings-prove-P3.json`.
- P5–P8: their batch timed out on a seed at 1100 after the other three widths had passed. The per-lock console lines for those widths are in `prove-P5-P8-console.txt`. 1100 re-ran on its own: `readings-prove-P6-P7-P8-w1100.json`. P5 at 1100 is in the console file.
- `readings-prove-P9-P10-P11.json`.
- `readings-p12.json` and `readings-p12-prove.json`.

The spec now writes its readings after every width, and `CP61_WIDTHS` runs a single width.

Unit halves:
- `comps57/comps57.test.tsx`: the needs-details ring, the slim line, the opening words, the Scout closed and open, and the tile last or absent.
- `materialsPageSmoke.test.tsx`: the populated page and the day-one smoke.

Screenshots: `shots/` (open, closed, scout-example, panel-comp, panel-results and day-one, at each width).

## Deletions
- `comps57/CompsPodium57.tsx` (the podium) and `comps57/CompsScout57.tsx` (v57's banded Scout), replaced by `CompsScout61.tsx`.
- Copy: `compsLine57`, `compsEmptyLine57`, and `EXPLAINER_LABEL57` / `EXPLAINER_HEADING57` / `EXPLAINER_LINE57`.
- The v57 podium and Scout CSS (79 lines in comps57.css). The v57 sizes were replaced in place, not overridden.
- Harness locks N1, N7, N9, N10 and N11's day-one half, from comps57.measure.ts and its mutations. Each is listed with its replacement in tests/e2e/RETIRED-comps-v61.md.
- The page header on this page, except for a writer with no manuscript at all.

## Un-ruled designer calls (for Nick)
1. **The typewriter only on the two places** (the opening heading and "The Scout"). Everything else the page and its panel set in the typewriter is now the serif. That includes headings shared with Query letters' styles, overridden on this page only.
2. **The 22px opening heading.**
3. **The slim closed row and its words**: "N comparable titles for <title>, M of them out with queries" and "What comparable titles are for".
4. **The dashed ring with a dash** for a comp that needs details (cards only; the panel keeps the plain ring), and **the dashed "Add a comp" tile**.
5. **"1 of 5" and the arrows removed** from the Scout. The example is one still picture behind a link.
6. **Day one: the opening card plus v46's steps.** "How it works" on day one repeats what the steps card shows.
7. **The page now differs from Query letters and Versions**: no header, 160 margins against their 96, and smaller type.

Also for Nick:
- the shell's footer keeps its typewriter headings (not this page's to change);
- the no-manuscript state keeps the header's title;
- v46's day-one steps card keeps its typewriter heading.

## Deferrals (owner)
- `lib/compsShelf.podiumOf` is kept with no caller (a tested lib). Nick: delete it, or keep it for a future "best" surface.
- Typewriter left on the footer and the day-one steps heading. Nick: rule after seeing v61.
- `comps-v61` is not merged to main. Nick, as with the rest of the dev line.

## Dev
https://scriptally-dev.web.app serves `index-gbcCroOv.js` (checked against the build), built from a clean checkout of
`dev/line-…-qlv9-pk64-cv57-cv61` @ 42eaa6189 (a fast-forward of the …-cv57 line to `comps-v61`). Hosting only; no rules or
functions changed. Nothing went to prod.
