# Query list headings v1 — report

Nick's ruling, 4 Dec 2026: "go with birds eye lines". Branch `query-list-headings-v1`, NOT merged. Dev only.

## False premises and things found at Step 0

1. **Dev no longer served `ebc10e1e2`.** At 12:37Z dev served `index-CGzITZhg.js`, built from `comps-v46` (99c56da28's code, cut from ebc10e1e2). This branch is cut from the pushed tip of `comps-v46` (195fc1e0b). Its diff from ebc10e1e2 does not touch `QcPage151.tsx`, `queryListDefault.css`, `smart172.ts` or the measure, so the brief's line numbers held.
2. **Materials overview v1 was briefly off dev.** The comps-v46 deploy at 12:25Z did not contain `dev/line-…-qrd1-mov1`. By deploy time another session had merged both into `dev/line-…-qrd1-cv46-mov1` (585c051ee), and dev served that. This branch's deploy is built on that line, so dev now carries comps-v46, Materials overview and these headings.
3. **CLAUDE.md says "Direct-to-main only, no feature branches".** Its Deployment section also says "merge yours into it as a new branch". The brief and the established dev-line practice use branches, so I followed the brief.
4. **`qldFixture.mjs` has six campaigns, not four.** It also has `undated` and `v142`, added by Desktop Birds-eye v1.4.1/v1.4.2. The new locks use the brief's four. The existing `campaigns at …` test still loops over all six, and its `WANT` table has no `undated` entry. So it throws `Cannot read properties of undefined (reading 'offer')` at `undated`. This happens on every build. It is the only red in that test: one, week, fort and full pass. Fixed later in this branch by narrowing the loop (see "Follow-up" below); `WANT` is unchanged.
5. Every other premise in 0.4 and 0.5 held. The other readers of the heading (`qc1533`, `qc154`, `lf1`, `pc3`, `deskBirdsV14x` measures) read Group = Status or Birds-eye. They are untouched.

## Gates

| | baseline (comps-v46 e967df9e1, a clean copy) | final (this branch) |
|---|---|---|
| tsc `--noEmit` | exit 0 | exit 0 |
| vite build | exit 0, no error/warning lines | exit 0, no error/warning lines |
| Vitest | 2 failed / 14381 passed / 3 skipped (1036 files) | 1 failed / 14382 passed / 3 skipped |

- **The baseline reds were already there before this branch.** `todoNudgeClosePhase6` ("Analytics reads the derived tasks…") fails on both builds. `statusMarksV3Sources` SM3-8 timed out on the baseline (8.4s, under load) and passed in the final run.
- **tsc needs `NODE_OPTIONS=--max-old-space-size=8192` on this machine now.** With Node's default 2 GB heap it ran out of memory.

## What changed

- **Markup** (`QcPage151.tsx`): in What's next, the heading gains `qld-pile` (the five in `ACT172`) or `qld-tl` (No action needed, Closed). A pile's heading also gains `<i class="qld-dot" aria-hidden>`, coloured by `SW172[s.key]`. No text changes.
- **CSS** (`queryListDefault.css`): the brief's tables, with these details:
  - `.qc169 .qc153-grp:has(> .qld-sec)` has no top border, so qcv169's group line never doubles a pile line.
  - The 14px gap and the `#e2ddd3` rule go on the top-level heading itself. They are dropped when its group is the body's first child or follows the calm line.
  - The fold block under a pile has 12px above it.
  - The dot is `display: none` below 768px.
- `docs/decisions/query-centre.md` has a new section and a "Current state" line.

## Measurement

`tests/e2e/queryListDefault.measure.ts` now has two new tests, `headings at 1440` and `headings at 1280`. Both run through `npm run e2e:emu -- … -g "headings"`, on the four campaigns. Both pass every lock.

- **Pile lines:**
  - height 34, ground `rgb(250,248,245)`, both inset hairlines
  - padding 0 18
  - the dot is 8×8 and its colour equals the panel key's dot for that pile, 8px before the name
  - the name is Source Serif 600 13px, `0.78px` (.06em) letter-spacing, uppercase, `rgb(74,79,90)`
  - the count is 14px, normal letter-spacing, no transform, `::before` is `"· "`
  - the reason is italic, right-aligned, its right edge at the 18px inset
  - the section has no border
  - the line sits flush under the last pile's last row, which has no bottom border (so no doubled line)
- **Top-level:**
  - all three compute the same font, colour and padding (`20px 18px 10px`)
  - Special Elite 22px `rgb(28,19,15)`
  - after the first item: 14px margin and `1px solid rgb(226,221,211)`
  - none on the first item, and none after the calm line (one, week)
  - reason and Hide at the 18px inset
- **Consider closing open:** Hide's right edge is at the 18px inset, the reason sits before it, and the line is still 34px.
- **A pile picked in the panel** (Materials requested) is a pile line.
- **Contrast, measured on the rendered page (both sizes):**

  | | ratio |
  |---|---|
  | name on the ground | 7.75 |
  | count on the ground | 7.46 |
  | reason on the ground | 7.46 |
  | reason on white | 7.91 |

### Red-before

The same file was copied onto the base build and run once with `QLH_BASELINE=1`. That run recorded `ledger/before-1440.json` and `ledger/before-1280.json`:

- every heading's `textContent`, `data-label`, `data-count` and section `aria-label`, for the four campaigns, Consider closing open, and the req-only pick
- the Group = Status and Group = None headings' text and computed style

On this branch, all of these equal the base at both sizes. Text, label, count and aria-label are unchanged everywhere, and Status and None compute identically.

### Existing locks in the file

- **`memory, keyboard, contrast`:** passes.
- **`campaigns at …`:** one, week, fort and full pass. It failed at `undated` until the follow-up below narrowed it to those four.

### Shots

All in `shots/`:

- `before-` / `after-{one,week,fort,full}-{1440,1280}.png`: the whole card. These are taken with the window made 3200px tall, because the list scrolls inside the page.
- `before-` / `after-close-open-{1440,1280}.png`: Consider closing, opened.

## Deploy (dev hosting only)

1. **Checked what dev was serving.** It served `index-CjrvFJ-Z.js`. A clean `build:dev` of `origin/dev/line-…-qrd1-cv46-mov1` at 585c051ee gave the same hash, so that is the line dev was built from.
2. **Built a new line.** Created `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1`, which merges this branch onto that line with no conflicts, and pushed it at c68a39a12.
3. **Gated the merged line.** In a clean checkout of the pushed tip: tsc exit 0, and `build:dev` passed with no errors.
4. **Deployed.** The deploy command first re-checked that dev still served the expected bundle. It then ran `firebase deploy --only hosting --config firebase.dev.json --project scriptally-dev`.
5. **Confirmed.** Dev now serves `index-lj9pFgO2.js`, the hash from that build.

Nothing else was deployed: no rules, no functions, nothing to prod.

## Chosen here, not in the brief

- **Pile reason never wraps.** It is `white-space: nowrap` with an ellipsis, so a long reason cannot break the fixed 34px. No reason clips at 1280 today.
- **Spacing inside a pile line is 8px between items.** The gap between dot, name, count, reason and Hide follows the mock's `.gp` value. A top-level heading keeps the 10px gap.
- **Status and None use the menu's description line.** The measure picks Group = Status and None by that line, with a dispatched click. At 800px tall, the "No grouping" item sits below the fold.
- **`heads()` waits for the list body before reading.** It saves `no-list.png` if the body never appears. One 1440 run read the list before it rendered (`fort`); a later run did not repeat it.

## Follow-up (cfe30fd19, test-only, no redeploy)

- `campaigns at …` now runs over its own four campaigns (one, week, fort, full), the same `OWN` list `headings at …` reads, so a campaign added to the shared qldFixture can no longer fail it. `WANT` is unchanged; `undated` and `v142` stay with the Desktop Birds-eye v1.4.1/v1.4.2 measures. Whole file run with `npm run e2e:emu` at 1440×900 and 1280×800: 6 passed (setup, campaigns at 1440/1280, memory/keyboard/contrast, headings at 1440/1280).

## Left

- Closed's Hide when open (top-level) is not separately measured. Its rule is the same `margin-left: auto` path as No action needed's reason.
