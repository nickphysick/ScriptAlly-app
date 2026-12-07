# Query letters v7.1: wider side margins, and "The letter" tab only as tall as the list

Ref: `design-refs/query-letters-v7-1/query-letters-v7-1.html` (SHA256 `ea178f7e…5874`, verified, committed with phase 1).

- **Branch:** `query-letters-v7-1`. It was cut from the line dev served, `dev/line-…-vv10-qlv6-msf1-qlv7` @ `0fa14ed6e` (`index-DnhE-JqG.js`).
- **Merged line:** `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2-ncp1-tw1-vv8-mov3-tw11-vv8f-vv8h-mov31-vv9-vv10-qlv6-msf1-qlv7-qlv71`. The branch already contained the served line, so the merge was a fast-forward to `5524c7e51`, plus this report.
- **Deployed to dev:** hosting only, **`index-CAhGJh7x.js`**.
  - Built from a clean scratchpad checkout of the pushed tip, with no `demo-scriptally` in the bundle.
  - Before the deploy, dev was still serving `index-DnhE-JqG.js`. After it, the served hash matched the build.
- **Not touched:** main, prod, rules, `firebase.json`, `src/types.ts`, the shared tokens, other pages' margins, widths and scrollers, the Dashboard, the navy header, Versions, Comparable titles, Packages, Manuscripts, the Materials overview, StatusDot, MountCard/MountPanel, HubHeaderBar, recomputeQuery, `correctionGuards.ts`, `packageMetrics.ts`, `AllManuscripts.tsx` and the phone page.

## False premises

1. **"The Materials pages' side margin" is not a shared setting.** Each page sets its own padding (`.ql5p { padding: 0 var(--work-gutter) 64px }` in `v5/qlv5.css`). The tokens it uses, `--work-gutter` (32) and `--work-max` (1660), are shared by every workspace page, so changing them would have moved the Query Centre and the rest. They are unchanged. The switch is a class (`mat-margins`) that only Query letters adds.
2. **The maximum width wins at 1920.** Content is capped at 1596 (`--work-max − 2 × gutter`) and centred. At 1920 the content therefore sits 118 from each edge both before and after: the cap's centring is wider than the 96 clamp. The new margin shows from about 1288 down to 768.
3. **"The list is sometimes taller than the letter."** With the seeded data this doesn't happen as the page loads. The letter card (three cards plus the results line) is taller than the list at every width from 1100 to 1920. The list is taller only once the retired list is folded open at 1920 (421 against 367). The lock tests both cases.
4. **The first Versions baseline was noisy.** The 1920 capture differed from itself in the notice text (977 px) when re-run on v7's own bundle, because the fonts had not loaded. It was re-taken on v7's bundle with fonts loaded, and every other-page comparison now differs by 0 px.

## Step 0: before and after

Measured from the sheet's edges to the content. Rows are the header, explainer card, notice and workspace, which all line up.

| width | margin before (v7) | margin after | rule |
|---|---|---|---|
| 1920 | 118 | 118 | capped at 1596, centred |
| 1440 | 32 | 96 | clamp → 96 |
| 1288 | 32 | 96 | clamp → 96 |
| 1100 | 32 | 82.5 | 7.5vw |
| 900 | 32 | 67.5 | 7.5vw |
| 390 | phone page | phone page, 0 px different | untouched |

"The letter" tab with Voice-led open. "Empty" is the gap from the last card's bottom to the card's bottom.

| width | before: card / list / empty | after: card / list / empty |
|---|---|---|
| 1920 | 934 / 942 / 667 | 367 / 367 / 33 (folded open: 421 / 421 / 88) |
| 1440 | 754 / 762 / 467 | 531 / 531 / 33 |
| 1288 | 640 / 648 / 209 | 600 / 600 / 33 |
| 1100 | 640 / 648 / 120 | 645 / 645 / 33 |

- The list no longer scrolls at any width.
- At 1920 folded open, the list's own height (421) sets the card's height, and the 88 empty is the room left under the cards.
- Results keeps v7's sizing: the QL7-R/S/H locks pass unchanged, with the workspace at 640 and 754.

## Gates: baseline (`0fa14ed6e`) against final (`5524c7e51`)

- **tsc** (`NODE_OPTIONS=--max-old-space-size=4096 npx tsc --noEmit`): exit 0 in both.
- **build:** clean in both. The grep for errors and warnings found only the expected chunk-size note.
- **Vitest baseline:**
  - ` Test Files  1 failed | 1048 passed (1049)`
  - `      Tests  1 failed | 14564 passed | 3 skipped (14568)`
- **Vitest final:**
  - ` Test Files  1 failed | 1049 passed (1050)`
  - `      Tests  1 failed | 14572 passed | 3 skipped (14576)`
- **Inherited failure:** the one failure both times is `todoNudgeClosePhase6`, which was already failing on the line. The final run adds the 8 cases in `qlv71.test.tsx`.

## Commits

- **`852e1a73a`** Query letters v7.1 — phase 1: wider side margins on Materials pages (Query letters first)
  - `design-refs/query-letters-v7-1/SHA256.txt`
  - `design-refs/query-letters-v7-1/query-letters-v7-1.html`
  - `src/components/letters/QueryLettersPage.tsx`
  - `src/components/materials/materialsMargins.css`
  - `src/components/materials/materialsMargins.ts`
  - `tests/e2e/pageWidth.measure.ts`
- **`5524c7e51`** Query letters v7.1 — phase 2: The letter tab fitted to the list, results line
  - `src/components/letters/QueryLettersPage.tsx`
  - `src/components/letters/v7/ResultsV7.tsx`
  - `src/components/letters/v7/qlv7.css`
  - `src/components/letters/v7/qlv71.test.tsx`
  - `src/components/letters/v7/workspaceSize.ts`
  - `tests/e2e/queryLettersV7.measure.ts`
  - `tests/e2e/queryLettersV71.measure.ts`
- The report commit follows these.

What changed:

- **Margins:** `.mat-margins.mat-margins { padding-left/right: clamp(24px, 7.5vw, 96px) }`, inside `@media (min-width: 768px)` only. The class is doubled so it beats `.ql5p` whichever stylesheet loads first.
- **The letter tab:**
  - The workspace takes a measured size on Results only.
  - On The letter it gets `ql7-nat`: the grid stretches the card and the list to the taller of the two, and nothing on that tab scrolls.
- **Tab switches:** `holdInPlace()` (`workspaceSize.ts`) records the navy band's top before the switch, then corrects the page scroller for 12 frames so the band stays where it was.
- **The results line:** `ResultsLineV7` sits under the three cards.
  - Hero colour; "**m** of **n** asked for more" with the numbers in typewriter.
  - The bar in the four groups, using the hero's colours.
  - "See results →", which switches the tab.
  - With nothing sent, it shows "Not sent yet" and the link, with no bar.
- **One v7 lock re-scoped:** QL7-H (the workspace is at least 640 and shows four rows) now applies to Results only, as the brief says. Its other checks are unchanged.

## Locks, red proofs and populations

Every lock is in `tests/e2e/queryLettersV71.measure.ts` (emulator, `seed-ms-1`), with the source locks in `qlv71.test.tsx`.

- **Green run:** run 6, the spec on its own: **24 passed**.
- **Red proof** with `QL71_BREAK=all`: **18 failed, 4 skipped, 2 passed**.
  - The 4 skipped are the screenshot tests, which don't run under a break.
  - The 2 passes are QL71-M at 1920 and QL71-P, explained below.

| lock | population | red under break |
|---|---|---|
| QL71-M margins (header, card, notice, workspace equal the rule) | 1920, 1440, 1288, 1100, 900 | 1440, 1288, 1100, 900 red. **1920 cannot go red:** the 1596 cap centres the content at 118 either way. |
| QL71-M2 Query Centre and Versions keep their edges and pixels (sheet only, ≤4 px) | 3 widths × 2 pages | all 6 red |
| QL71-N the card is its natural height, never shorter than the list, the list doesn't scroll, empty ≤ 40 | 1920 (with the retired list folded open too), 1440, 1288, 1100 | all 4 red |
| QL71-R the line's numbers, parts and colour equal the hero's; "See results →" switches the tab; the not-sent state | 1440, 1288 | both red |
| QL71-B the band within 2 px through ten switches (five round trips) | 1440, 1288 | both red (requestAnimationFrame stubbed) |
| QL71-P the phone page pixel-identical to v7 | 390 | **not red** (see below) |
| QL7 v7 locks (Results sizing, reach, overflow, header) | as in v7 | run 2: every v7 test passed |
| no sideways overflow (QL7-O plus pageWidth W3/W4) | five widths | covered by the v7 run and `pageWidth` |

**QL71-P has no red proof.** None of the break keys reaches the phone page, because the margin rule sits inside the 768 media query. The same pixel comparison does go red in QL71-M2 (the Query Centre and Versions), so the comparison is known to catch a change. Under CLAUDE.md's testing rules, a visual check doesn't need its own red-before proof.

**Order sensitivity.** Run the v7.1 spec on its own, not combined with v7's. One of v7's journeys saves a comp that has no undo, which changes the Versions notice count and turns two QL71-M2 checks red.

## Checked on deployed dev

Run on `https://scriptally-dev.web.app` (`index-CAhGJh7x.js`) with the harness login (`ALLOW_LIVE_FIRESTORE=1`), read-only locks only, at 1288x650 and 1440x900: **15 passed** (including the sign-in setup).

- **QL71-M:** 96 on every block at both sizes.
- **QL71-N:**
  - 1440: card = list = 531, empty 33.
  - 1288: card = list = 600, empty 33.
  - The list doesn't scroll at either size.
- **QL71-R:** "17 of 33 asked for more", parts full 12 / partial 5 / waiting 10 / closed 6, identical to the hero, at both sizes.
- **QL71-B:** the band held at 272.8 (1440) and 145.8 (1288) through all ten switches.
- **QL7-R/S/H and QL7-O:** passed at both sizes.

## Screenshots, beside the ref

| | ref | emulator | deployed dev |
|---|---|---|---|
| The letter, 1288x650 | `ref/ref-letter-1288x650.png` | `shots/10-workspace-letter-1288x650.png` | `shots-dev/10-workspace-letter-1288x650.png` |
| The letter, 1440x900 | `ref/ref-letter-1440x900.png` | `shots/10-workspace-letter-1440x900.png` | `shots-dev/10-workspace-letter-1440x900.png` |
| The letter, 1920x1080 | `ref/ref-letter-1920x1080.png` | `shots/10-workspace-letter-1920x1080.png` | — |
| Results, 1288x650 | `ref/ref-results-1288x650.png` | `shots/10-workspace-results-1288x650.png` | `shots-dev/10-workspace-results-1288x650.png` |
| Results, 1440x900 | `ref/ref-results-1440x900.png` | `shots/10-workspace-results-1440x900.png` | `shots-dev/10-workspace-results-1440x900.png` |
| Results, 1920x1080 | `ref/ref-results-1920x1080.png` | `shots/10-workspace-results-1920x1080.png` | — |
| On load | `ref/ref-load-*.png` | `shots/01-load-*.png` (also 1100 and 900) | `shots-dev/01-load-*.png` |

v7's before-shots are in `reports/query-letters-v7/shots/`.

## How another Materials page turns the margin on

Import `MATERIALS_MARGINS` from `src/components/materials/materialsMargins` and add it to the page root's `className`.

## Questions for Nick

1. **At 1288 on Results, the navy band wraps** and puts Rename and Retire on a second line. The ref wraps the same way. *Recommend:* keep it as the ref has it.
2. **Should the list's tray stretch with the card?** On The letter, the list's frame stretches to the card's height, leaving blank space under the last row when the card is taller. That is what "never shorter than the list" gives when both are framed. The other way would leave the list at its own height, with the two frames' bottoms not lining up. *Recommend:* keep the matched bottoms.
3. **QL71-M at 1920 can never go red,** because the 1596 cap centres the content at 118 whatever the margin. *Recommend:* accept it. The other four widths prove the rule. Widening the cap would change every workspace page.
