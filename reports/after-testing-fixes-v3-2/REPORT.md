# After testing fixes v3.2 — cjSend's done screen floor 0.75 (3 Dec)

Branch `after-testing-fixes-v3-2`, cut from `dev/line-vv7-atf31` (cae074340). Emulator only; no dev screenshots.

## False premises
None found. One note: dev no longer served `dev/line-vv7-atf31` when this started — it serves
`dev/line-vv7-atf31-cfp1-vv7r` (87eaa7876, `index-lRAb3TTy.js`), which contains cae074340. The branch is cut from
cae074340 as briefed and merged onto the served line for the deploy.

## What changed
- `PreviewTilt` takes a `floor` prop (default `PVT_FLOOR` 0.78). New `PVT_FLOOR_SEND_DONE = 0.75`.
  The floor governs the scale's clamp and "over" (the fold). **Tight still trips at 0.78**, so every screen gives up its
  illustration, headline and explanatory line exactly as before (the line stays hidden at 900; the 18px tight margin stands).
- `QcCardJourney` passes `floor={PVT_FLOOR_SEND_DONE}` only when `phase === "done" && spec.kind === "send"`. Log a query,
  Record a response, Add an agent and the other card journeys are untouched (0.78, measured below as `data-floor`).
- The fold stays at the latest two steps; nothing folds further.

## Measurement (1440 wide, emulator)
| screen | 900 before | 900 now | 790 before | 790 now |
|---|---|---|---|---|
| cjSend | 0.849 · 0 | 0.849 · 0 | 0.78 · scroll 17 | **0.75 · scroll 0** |
| cjClose | 0.863 · 0 | 0.863 · 0 | 0.863 · 0 | 0.86 · 0 |
| cjOffer | 0.863 · 0 | 0.863 · 0 | 0.86 · 0 | 0.86 · 0 |
| cjReopen | 0.863 · 0 | 0.863 · 0 | 0.828 · 0 | 0.828 · 0 |

"Before" for cjSend is the red-before run on cae074340; for the other three it is the v3.1 report's final run (only
cjSend was re-run red). cjClose at 790 reads 0.86 now against 0.863 then: a run-to-run settle, no code touches it.

cjSend at 790: card 602px at true size (folded, "1 earlier step · show", 2 steps shown); stamp bottom 689.8 against the
footer at 698 (was 707.8 / 698). It fits at the 0.75 floor with ~8px to spare, so no scroll needed accepting.
At 900 cjSend is not over (663px card at 0.849, 3 steps, no fold).

## Tests
- `tests/e2e/afterTestingFixesV31.measure.ts`: cjSend's floor is 0.75 at 900 and 790, still folded to two at 790; the
  other card journeys' floor stays 0.78; scale check is ≥ 0.75 for cjSend only; a scroll at the 0.75 floor would be
  logged as accepted rather than failed (it did not happen).
- Red-before on cae074340 (`red-before/`): 3 red — 790 scrolls by 17, stamp 707.8 below footer 698, floor null/null.
- Green (`ledger/`, `readings.json`, `run.txt`): all four card journeys, 65/65 checks, 5 passed.
- `journeyQueryCard.test.ts`: the 0.75 constant, `fitScale`'s floor argument, only QcCardJourney passes `floor=`, tight
  keyed to PVT_FLOOR and over keyed to `floor`.

## Gates
- Baseline (cae074340): tsc 0; build clean; Vitest 3 failed / 14,347 passed / 3 skipped (todoNudgeClosePhase6, plus
  statusMarksV3Sources SM3-8 and todoJourneys11 "the waited words", both from the merged line).
- Final: tsc 0; build clean; Vitest 1 failed / 14,350 passed / 3 skipped (todoNudgeClosePhase6, the known red).
