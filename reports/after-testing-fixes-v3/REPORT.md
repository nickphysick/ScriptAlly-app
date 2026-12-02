# After testing fixes v3 — report (2 Dec 2026)

Branch `after-testing-fixes-v3`, cut from `dev/line-tdv1-qlv5-tdv11` at fe7acb546 (what dev was serving, `index-BuojK-A_.js`; it contains ab237ab51). Dev now serves **`dev/line-tdv11-atf3` = b470ac48f, `index-DxH3aBgl.js`** (served JS says `release:"b470ac48f"`). Not merged to main. Prod untouched.

## False premises

None. All six held on the base: (a) `guidelineAsk` read ql/syn/sample only; (b) `Pieces` had three slots; (c) `CardFit` at 372/330; (d) all three journeys drew `QcCard154 … preview`; (e) the thread named an extra by its label "Also"; (f) `--laq-ochre: #9a7233` and a hard-coded `#fbf7ef`. The patch applied cleanly (`git apply --check`). The pack's 14 files matched SHA256SUMS. (The zip nests a folder; it was flattened into `design-refs/after-testing-fixes-v3/`.)

## Commits

| sha | what |
|---|---|
| fba72fb33 | Phase 1 — "Something else" reaches the query |
| 0c960e930 | the pack |
| 0257f284a | Phase 2 — PreviewTilt + the slide-out card in Log a query |
| 61973dbe7 | Phase 3 — the slide-out card in Record a response and the card journeys |
| 7f273f3bb | Phase 4 — the contact card in Add an agent |
| a527ec034 | Phase 5 — navy on sand |
| b470ac48f | measured: PreviewTilt counts the stamp's hang; the rendered checks |

## Gates: baseline vs final

| | baseline (fe7acb546) | final (b470ac48f) |
|---|---|---|
| tsc | 0 errors | 0 errors |
| vite build | clean | clean |
| Vitest | 1 failed / 14,300 passed / 3 skipped (1,025 files) | 1 failed / 14,332 passed / 3 skipped (1,030 files) |

The one red in both is the same: `todoNudgeClosePhase6.test.ts › Analytics reads the derived tasks before any stance`. It is on the base and this work does not touch it.

## New tests and red-before

- `src/lib/queryActions/asksParity.test.ts` (11): `guidelineAsk` (all four; CV only), `askItems` (4, fourth CV), `askFill` (no packages → pieces with other; an exact package still gives pieces when the card has a Something else; none on the card → no `other` key), `logPayload` (materialsWanted ends "A writing CV", sentMaterials ends "Also: A writing CV"; an empty box sends nothing; a package send is unchanged), `whatWent` (4, the fourth kind null), `buildCardView` (the query step's chips end "A writing CV", never "Also"). **Red-before:** with the four Phase 1 lib/view files reverted, 8 failed. The 3 that stayed green are guards (no key when none on the card, an empty box, a package send unchanged), which hold on both.
- `previewTilt.test.ts` (5): `fitScale` (≥ h → 1; between → room / h; below the floor → 0.78; unmeasured → 1), the turn is 1.5. Red on the base by absence (no module).
- `journeyQueryCard.test.ts` (6): `journeyCardOf` (done → live card, "logged"; review with a stage move → "future" with the new step at noon and the planned fields; review without → planned query, plain), plus a source lock that Log a query, Record a response and the card journeys draw PreviewTilt over the host's `renderCard`, with no QcCard154. Red on the base: there is no module, and both views imported QcCard154.
- `agentContactCard.test.tsx` (7): rows Based in / Takes queries / Open to queries / Replies in / Genres in that order; values from `placeOf` and `factBoxes`; "Not known yet"; Asks for = `askList` with the paperclip on the CV; stars only when rated; aria-hidden, no button or tab stop; a source lock on QcAddAgent/host. Red on the base: there is no module, and `CardFit` was present.
- `laqSelColour.test.ts` (3): the tokens, the ticked ground, no brown in the sheet's rules. **Red-before:** 3/3 red against a527ec034^.
- Rendered: `tests/e2e/afterTestingFixesV3.measure.ts` on the emulator (`npm run e2e:emu`). Ledgers are in `ledger/`, readings in `readings.json`, shots in `shots/`.

## Rendered results (emulator, 1440 wide)

Phase 1 + 5, Materials step: **16/16**. Ask card lists four; a fourth tick `[data-k=other]`; ticking it opens `other-tx` prefilled "A writing CV". After "I sent what Vera asks for", the track reads **4 pieces**. What went has **4 tiles, 2 columns (`is-2`)**, the fourth "A writing CV" with the paperclip and kind "". No brown on the Materials step or the review.

Phase 4, Add an agent: **20/20**. Review: contact card in PreviewTilt, no `.cl262-card`, scale 1, turned 1.5°, Agent fit beneath, "This is what goes on Wren's card."

Every end screen (scale · stamp bottom / footer top · scroll):

| screen | 1440 × 900 | 1440 × 790 (tight in every case) |
|---|---|---|
| Log a query, logged | 0.863 · 751.6 / 808 · none ✓ | 0.78 · 711.6 / 698 · **scrolls 29** ✗ |
| Record a response, done | 0.863 · 761.7 / 808 · none ✓ | 0.78 · 714.7 / 698 · **scrolls 30** ✗ |
| cjSend, done | **0.796** · 793.1 / 808 · none (✗ on the ≥ 0.85 target) | 0.78 · 782.1 / 698 · **scrolls 99** ✗ |
| cjClose, done | 0.863 · 714.9 / 808 · none ✓ | 0.802 · 682.9 / 698 · none ✓ |
| cjOffer, done | 0.863 · 715.1 / 808 · none ✓ | 0.802 · 683.1 / 698 · none ✓ |
| cjReopen, done | 0.863 · 738.8 / 808 · none ✓ | 0.78 · 693.8 / 698 · **scrolls 9** ✗ |
| Add an agent, added | 0.94 · 792.4 / 808 · 1px ✓ | 1.0 · 614.4 / 698 · none ✓ |

Nothing is clipped left or right anywhere (min 23.6px). Every card is turned exactly 1.5° (matrix read back). At 900 the width binds, not the height: the 540-wide card in a ~490 column gives 0.863. Every review screen draws the slide-out card (`[data-jqc=card] [data-qc152]`), never `.qc154-card` or `[data-qc173=card]`. On Log a query's review: strip, tabs, one query message, the footer's words, no "Record a response", no ✕, no pencils. Record a response and the card journeys preview "as it will be" (`future` mode).

**The 790 overflow is not a fitting bug.** All four hit the 0.78 floor with tight set (no illustration, no headline). The card is simply taller than the room. In this harness the materials line wraps ("A writing CV" drops to a second line), which the pack's own `mba3-laq-logged.jpg` does not show; harness fonts render ~10% wider. That accounts for some of Log a query's 29px, not all of it. The baked rules stop at "gives up its illustration and headline (and closes up its spacing)", and PreviewTilt's own rule is that a window too short for even that scrolls. So I changed nothing further; it's yours to rule (item 8 below).

**A real bug in the patch, fixed (b470ac48f):** PreviewTilt measured the room from the space's children. The box's bottom margin (the stamp's hang, 26–30px) collapses through `.laq-slipw`, which has no padding or border, so the room was overstated by that much. Now counted. It did not change the floor cases above; it matters at heights between.

## Phase 5 — colours

- Ticked row: outline `rgb(42, 58, 82)` 1.5px, ground `rgb(239, 230, 214)`. Tick `rgb(42, 58, 82)`, its ✓ white. Something else field focus ring navy. Selected radio option: navy 2px ring, navy dot, sand ground. Fork tile icon square: the harness book has no packages, so no fork tile drew; it is the same `var(--laq-sel)` in the sheet.
- No element in the journey computes to #9a7233 or #7a5a22 (swept every element on the Materials step and the review).
- Contrast on the sand: row title `rgb(28, 19, 15)` **14.76:1**; sub-line `rgb(111, 100, 91)` **4.65:1** (passes, narrowly).
- **The two sands:** the "What Vera asks for" card is `#efe7da` (rgb 239, 231, 218), the ticked row `#efe6d6` (rgb 239, 230, 214). Effectively the same colour, with a 14px gap: they don't touch. See `shots/laq-materials-1440x900.png`. Nothing changed.
- Other places those hexes appear (none changed): `src/index.css:55` `--o-pkg: #9a7233` (read by `packagesV2.css --ppv-pkg`); `src/lib/designTokens.ts:191` `oPkg` (and its test); `qcRespondStages.css:77–81`: Record a response and the card journeys still fall back to `#9a7233` / `#fbf7ef` / `#f6efe2` when `--sm` / `--st2` are unset; `todoNoteboard.css:399` `--cb-cream: #f6efe2`.

## todoWs.css

Kept the import. Every selector in todoWs.css starts `.tws…` or `[data-tws…]`, and its keyframes are `tws-`-prefixed. Measured: its 434 own selectors were run against the rendered Queries page and none matched a visible element outside a journey card.

## Beyond the brief (said so it can be undone)

- Escape now folds the fourth tick too (`s.pOpen.other`). The patch's Escape check listed only three.
- The old grid-card wrapper rules (`.laq-pv` / `.laq-pvw` / `.laq-pvc`, 13 rules) and CardFit's rules were deleted with the components they served.
- Phase 3 host card: `JourneyQueryCard` gained `mode` / `draft` / live `log` (the desk's `useQueryLog`), and `journeyCardOf` picks the mode. No second wrapper.
- e2e specs updated for the new card: cardJourneys{Send,Close,Offer,Reopen} read the status off the slide-out card's newest message; laqV21's full-width lock is superseded. In `addAgentV2.measure.ts`, five checks that compared the big number with the full card's Finish ring are marked SUPERSEDED: the contact card has no ring (item 9).
- `cardJourneysLib.openCardWithDoor` looks for grid cards the Queries list's default view no longer draws, and its Close label is stale ("Close it" → "Close the query"). My spec has its own finder; the shared lib is unchanged.

## Screenshots

From the emulator run of b470ac48f, in `shots/`: `aag-review-1440x900`, `aag-added-1440x900/790`, `laq-materials-1440x900`, `laq-review-1440x900`, `laq-logged-1440x900/790`, `rar-done-1440x900/790`, `cj{Send,Close,Offer,Reopen}-done-1440x900/790`. **Not from dev:** the browser pane is not signed in to scriptally-dev, and I can't enter the account password. They need Nick to sign in there first.

## Left for Nick to rule

1. A package's own extras still don't appear in the query card's materials count.
2. Whether QcCard154 is now unused by the journeys and can be retired. It's still the list's grid card elsewhere; untouched.
3. The phone's Log a query has the same three-material limit (phone parked; untouched).
4. The illustration is hidden on the logged screen at 900 tall and below.
5. The preview's one-line book row versus the full book tile.
6. Add an agent still highlights in slate while Log a query is now navy on sand.
7. The two sands on the Materials step: `#efe7da` vs `#efe6d6`, 14px apart.
8. **790 tall:** Log a query (29px), Record a response (30), cjSend (99) and cjReopen (9) scroll at the 0.78 floor. cjSend's card is also 0.796 at 900. The options are a lower floor, giving up more (the count line, the sentence), or accepting the scroll.
9. Add an agent's "big number = the card's ring" lock has nothing to compare against now that the preview has no ring.
10. Record a response and the card journeys still fall back to the brown when `--sm` is unset (qcRespondStages.css:77–81).
