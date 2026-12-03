# After testing fixes v3.1 — report (3 Dec 2026)

Branch `after-testing-fixes-v3-1`, cut from b470ac48f (`dev/line-tdv11-atf3`). Not merged to main. Prod untouched.

## False premises

1. **Dev was no longer serving b470ac48f.** Overnight two sessions deployed on top of it: dev served `dev/line-tdv11-atf3-fd1-vv7` at 79f9d61dd (`index-CuSmYxVN.js`; Dashboard first days v1 + Versions v7 merged over b470ac48f). Neither touches a journey file. Per CLAUDE.md the deploy merges this branch onto that line (see Dev line below), rather than deploying b470ac48f's line and taking their work off dev.
2. **`#eef2f6` is not AgentCard262's `--ag-t`.** Nothing under `src/components/agents/` defines `--ag-t` or `#eef2f6`. The token is Add an agent's own (`qcAddAgent.css:13`, `--ag-t: #eef2f6; --ag-l: #c3cedb`, described there as "the agent card's band slate"); `#c3cedb` is also `NO_QUERY_RIM.rimHi` in lib/stageColours. The values are the ones you gave, so they are used as given.

Everything else held: the tight list was in `previewTilt.css`; all three query journeys draw their line as `p.laq-yl`; the card has a collapsed-history treatment (below); the brown fallbacks were at `qcRespondStages.css:77–81`.

## What changed

- **Ruling 1, the line.** `previewTilt.css`: `.laq:not(.aag) [data-pvt-space][data-pvt-tight] .laq-yl { display: none }`. Log a query, Record a response and the four card journeys give up the explanatory line when tight. Add an agent is left out: its line names what the agent's card still lacks, and the contact card has no footer that says it. The floor stays 0.78.
- **Ruling 1, cjSend.** The card has a collapsed history: QcCard152 §2.8, the fold ("N earlier steps · show"; more than five steps fold all but the last three). I used that fold, nothing new:
  - QcCard152's two constants are now read through a context (`ThreadFoldCtx`, default 5 / 3, so every other card is unchanged).
  - PreviewTilt says when a tight screen is still too short for the card at the floor (`data-pvt-over` on the space, `PvtOver` to the card; set, never unset, like tight).
  - JourneyQueryCard folds to the latest two (`{ over: 2, keep: 2 }`) only when the host asks (`foldWhenShort`) and the screen is over.
  - Only CardJourneyHost asks, only for Send's done screen.
- **Beyond the ruling (my call, undo if you disagree):** the tight screen's bottom margin was 26px, sized for the untight stamp's 22px hang, but tight hangs the stamp only 10px (`bottom: -10px`). It is now 18px: the 10px hang plus the 8px of air the untight stamp keeps (30 = 22 + 8). This is what took Record a response from 3px over to fitting. No other rule changed.
- **Ruling 2.** `qcLogStages.css`: Log a query's ask card (`.laq[data-qls="root"] .laq-asks`) is `#eef2f6` with a 1px `#c3cedb` hairline (inset shadow, so no size change), and its inner rule above the foot is `#c3cedb` too. "From {First}'s card" was `#7d7268`, which reads only 4.17:1 on the slate; it is now the sheet's own `--laq-mut` `#6f645b` (5.11:1). The empty version ("Nothing on {First}'s card…") keeps its outline. Record a response's ask card keeps its status tone (`--sc`).
- **Ruling 3.** Add an agent: no change (measured below, 10/10).
- **Ruling 4.** `qcRespondStages.css`: every `var(--sm, #9a7233)` is now `var(--sm, #2a3a52)`, and `var(--st2, #fbf7ef | #f6efe2)` is `var(--st2, #efe6d6)`. That covers Record a response and the card journeys: both roots carry `.laq.rar`. One comment in qcLogStages.css named the old hex; it now says "an ochre". Grep afterwards over every journey sheet (`qcLogStages.css`, `qcRespondStages.css`, `qcCardJourney.css`, `qcAddAgent.css`, `previewTilt.css`): no `#9a7233` or `#7a5a22`. `src/index.css --o-pkg` and `designTokens.ts oPkg` are not journey sheets and are unchanged.

## End screens (emulator, 1440 wide): scale · scroll

| screen | 900 before (b470ac48f) | 900 now | 790 before | 790 now |
|---|---|---|---|---|
| Log a query, logged | 0.863 · 0 | 0.863 · 0 | 0.78 · **29** | **0.842 · 0** ✓ |
| Record a response, done | 0.863 · 0 | 0.863 · 0 | 0.78 · **30** | **0.789 · 0** ✓ |
| cjSend, done | 0.796 · 0 | **0.849 · 0** | 0.78 · **99** | 0.78 · **17** ✗ (folded to two) |
| cjClose, done | 0.863 · 0 | 0.863 · 0 | 0.802 · 0 | 0.863 · 0 ✓ |
| cjOffer, done | 0.863 · 0 | 0.863 · 0 | 0.802 · 0 | 0.86 · 0 ✓ |
| cjReopen, done | 0.863 · 0 | 0.863 · 0 | 0.78 · **9** | **0.828 · 0** ✓ |
| Add an agent, added | 0.94 · 1 | 0.94 · 1 | 1.0 · 0 | 1.0 · 0 |

At 900 the query journeys are width-bound (0.863): the 540-wide card in a ~490 column. "Before" is the red-before run on b470ac48f with the same spec; "now" is the final run.

**cjSend at 790 still scrolls 17px (target missed).** With the line gone and the fold on, the card is 602px at true size (663 with all three steps). The fold can hide only one of three steps, and its own button takes back part of that step's height. At the 0.78 floor the stamp sits at 707.8 against the footer's 698. To fit at the floor the card would need to be about 580px at true size. I stopped there: the ruling stops at the fold, and I didn't invent more. It's yours.

**The line hides at 900 too.** The tight flag was already set at 900 on every query journey in v3 (that is why the illustration was gone at 900, v3 item 4); the line is on the same list, so it goes at 900 as well. Add an agent at 900 isn't tight and keeps everything.

## Colours measured (1440 × 900, Log a query's Materials step)

- Ask card ground `rgb(238, 242, 246)` = `#eef2f6`; hairline `rgb(195, 206, 219) 0 0 0 1px inset` = `#c3cedb`; inner rule `#c3cedb`.
- Ticked row ground `rgb(239, 230, 214)` = `#efe6d6`, outline `rgb(42, 58, 82)` navy, unchanged.
- Text on the slate: heading "What Vera asks for" **16.24:1**; "From Vera's card" **5.11:1** (was 3.82:1 on the old sand); each item "Query letter…" **16.24:1**; the foot ("I sent what Vera asks for") **7.03:1**. The package line ("Your {name} package matches it") isn't drawn on the harness book (no packages).
- With no status colour (`--sm` unset; read in Record a response and all four card journeys): a selected option has a navy ring and dot on `#efe6d6`; a ticked tile has a navy ring and tick on `#efe6d6`. No element in either journey computes to the brown. Before (b470ac48f) every one of those was `rgb(154, 114, 51)` on `#f6efe2` / `#fbf7ef`.

## Gates: baseline vs final

| | baseline (b470ac48f) | final |
|---|---|---|
| tsc | 0 errors | 0 errors |
| vite build | clean | clean |
| Vitest | 1 failed / 14,332 passed / 3 skipped | 1 failed / 14,334 passed / 3 skipped |

The one red in both is `todoNudgeClosePhase6.test.ts › Analytics reads the derived tasks before any stance`, on the base and untouched.

## Tests, each shown failing on b470ac48f first

- `tests/e2e/afterTestingFixesV31.measure.ts` (emulator), run against a build of b470ac48f (`red-before/`, 8 failed of 10) and then this branch (`ledger/`, `readings.json`, `shots/`):
  - **R1:** at 790 tight hides the line; no scroll; the stamp clears the footer. Run on every query journey plus Add an agent (which keeps its line). Red before: the line showed everywhere, and LAQ, RAR, cjSend and cjReopen scrolled.
  - **R2:** slate ground, hairline, ticked row still navy on sand, each text ≥ 4.5:1. Red before: `rgb(239, 231, 218)`, no hairline, 3.82:1.
  - **R4:** a selected option and a ticked tile drawn into the journey with `--sm` / `--st2` cleared; no brown in the journey; the sheet grep. Red before: brown in all five journeys, and `qcLogStages.css:31` plus `qcRespondStages.css:77–81` hit the grep.
  - Final: 9 of 10 pass; the one red is cjSend 790 (scroll 17, stamp 707.8 / 698), the gap reported above.
- `journeyQueryCard.test.ts` (+2, source):
  - only Send's done screen asks for the fold, and it uses `{ over: 2, keep: 2 }` through QcCard152's own fold;
  - the tight rule names `.laq-yl` for every journey but Add an agent;
  - the floor is 0.78.

  Red on b470ac48f by absence (no `FOLD_LATEST_TWO`, no rule).

## Branch, commits and dev line

See the commit list on `after-testing-fixes-v3-1` (`git log b470ac48f..after-testing-fixes-v3-1`). The dev line is in the closing message and the memory note.
