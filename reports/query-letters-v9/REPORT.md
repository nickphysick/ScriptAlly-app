# Query letters v9 — report (7 Dec 2026)

Ref: `design-refs/query-letters-v9/query-letters-v9.html`, SHA256 `46f1ace75888441eba8611e46140d1bdee9157eb1aef6276770e793b90308cce` (verified; committed with Phase 1).
Branch `query-letters-v9`, cut from the line dev was serving: `dev/line-…-qlv72-vv111-pk63` @ `c242c8af2` (`index-7v0px1-s.js`). That line contains Query letters v7.2 (`851b2dad9`, `b9cd79b5d`, merged by `10bce00b3`).
Merged line: `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2-ncp1-tw1-vv8-mov3-tw11-vv8f-vv8h-mov31-vv9-vv10-qlv6-msf1-qlv7-qlv71-vv11-qlv72-vv111-pk63-qlv9`. **Dev serves `index-C2nmk81E.js`** (built from `9a3ad4dfe`). main, prod and `release/live-1` were not touched.

## False premises

None of the brief's premises failed. Three things worth knowing:

- **`npm run build` does not build the app.** It builds the public/landing bundle (424 modules). The app is `build:dev` (dev deploy) and the emulator build (every e2e run). The build gate is recorded as asked. The app bundle was built and read in full three times (Runs A, B, D) and for the deploy.
- **There are two thresholds in lib/queryLetters.** `EARLY_DAYS_BELOW = 10` (the "Early days" line) is the one the brief names and the one used. `LETTER_MIN_SENT = 15` also exists (`letterFacts().early`). The card does not read it.
- **Submission packages v64 was not on the dev line** (Step 0.4). The brief anticipated this. At Step 0 its work was uncommitted in `/Users/nickphysick/ScriptAlly-pk64`. By the end of this session it was committed there (`86cceeea9` toolbar, `cbc14049f` corner tab), but not pushed and not on dev.

## Step 0

1. The ref exists and its hash matches.
2. Query letters v7.2 is in the served line (see above).
3. Query letters v8 is **not** in the line. No comparison card or status-coloured bars existed (`git grep "letters compare"` on the line: nothing). Phases 1 and 2 were built.
4. Submission packages v64 is **not** in the line. **Phase 3 was not built.** It waits for v64 to reach dev. No second toolbar or corner tab was built.
5. Bar colours before v9: hard-coded in `letters/v7/qlv7.css` as `.ql7p .ql7-k-full #2a3a52`, `-partial #8493aa`, `-waiting #fff` with an inset `#c3cfdd`, and `-closed #c5ccd6`. Packages' open-package bar (`Pk63Open`) shares those classes.
   - Stage colours live in `src/lib/stageColours.ts`, `STAGE_COLOURS`.
   - Packages' chart maps the groups through `GROUP_STAGE` in `packages/v63/Pk63Chart.tsx`.
6. The page already loads every figure the card needs, so the card needs no new read, query, index or rule:
   - per letter: `letterFacts` (queries, sent, `more` = `reachedRequest`) and `resultGroups`;
   - `letterIncludes`, and `compIds` resolved against the manuscript's comps;
   - `status` (retired = `"Retired"`) and `createdDate`.
7. Retired letters today:
   - They show as a "{n} retired letter(s)" link under the list, which opens rows with "Bring back" (`restoreVersion`).
   - Retiring uses `archiveVersion`.
   - Packages v63 has no toolbar and no order menu. v64's order options were not inspected: that work is another session's and is not on the line.
8. Baseline, recorded before any edit (below).

## Phases

| Phase | State | Commit |
|---|---|---|
| 1 — stage colours on the result bars | built | `ae9586eca` |
| 2 — How your letters compare | built | `9a3ad4dfe` |
| 3 — toolbar and "In use" corner tab | **waiting for Submission packages v64 on dev** | — |
| report, decisions, QL9-LIVE | — | this commit |

## The stage colours used

These are read from `STAGE_COLOURS` through `GROUP_STAGE`, never copied:

| Group | Stage | Band | Edge (1px inside) |
|---|---|---|---|
| Asked for the full | Full | `#b9c9da` | `#9fb3c8` |
| Asked for a partial | Partial | `#e8c0af` | `#e2b09c` |
| Waiting to hear | Queried | `#efe6d6` | `#e0d2bb` |
| Closed with no request | Closed | `#eceae6` | `#dedbd5` |

They match the ref's final `.k-f/.k-p/.k-q/.k-c` rules exactly.

- **How the segments are painted:** inline, by `ResultSeg` in `v7/ResultsV7`. Packages' `.ql7-sbar` in `Pk63Open` still reads qlv7.css's four classes, so the Packages page does not change.
- **Each segment's title:** "{n} {group in lower case}", e.g. "4 asked for the full".
- **What is unchanged:** the bar's `aria-label` and the Results tab's four counts with status marks.

## Gates: baseline against final

| | Baseline (`c242c8af2`, before any edit) | Final (phases 1+2 tree) |
|---|---|---|
| `npx tsc --noEmit` | exit 0, no output | exit 0, no output |
| `npx vitest run` | `Test Files  1 failed \| 1051 passed (1052)` / `Tests  1 failed \| 14602 passed \| 3 skipped (14606)` | `Test Files  1 failed \| 1052 passed (1053)` / `Tests  1 failed \| 14610 passed \| 3 skipped (14614)` |
| `npm run build` | `✓ built in 1.96s`, exit 0, only the chunk-size note | exit 0, only the chunk-size note |

The one Vitest failure is the known `todoNudgeClosePhase6` in both. The final run has the 8 new tests, all passing.

## Commits

- **`ae9586eca` Query letters v9 — phase 1: stage colours on the result bars**
  - `design-refs/query-letters-v9/query-letters-v9.html`
  - `src/components/letters/v7/ResultsV7.tsx`
  - `src/components/letters/v7/qlv7.css` (a comment only)
  - `src/components/letters/v7/qlv7Results.test.tsx` (the hero bar's style lock now names the Full band and edge)
  - `tests/e2e/ql9Emu.mjs`
  - `tests/e2e/fixtures/ql9-widths.json`
- **`9a3ad4dfe` Query letters v9 — phase 2: How your letters compare**
  - `src/components/letters/QueryLettersPage.tsx`
  - `src/components/letters/v9/CompareV9.tsx`
  - `src/components/letters/v9/qlv9.css`
  - `src/lib/queryLettersV9.ts`
  - `src/lib/queryLettersV9.test.ts`
  - `tests/e2e/queryLettersV9.measure.ts`
- **This commit:**
  - `reports/query-letters-v9/` (this report, the run logs, the screenshots)
  - `docs/decisions/packages-materials.md` (Query letters v9 section)
  - `tests/e2e/queryLettersV9.measure.ts` (QL9-LIVE, read-only)

## Locks and their red-before proofs

### Populations

- **Emulator fixture** (`tests/e2e/ql9Emu.mjs`, emulator only). Its facts are the fixture's own arithmetic, not lib/queryLettersV9's.
  - `ql9-four` has four live letters and one retired:
    - Character-first, in use: 15 sent (3 full / 2 partial / 6 waiting / 4 closed).
    - Short and sharp: 12 sent (2/2/5/3). It ties Character-first's share exactly, so the one with more sent goes first.
    - Setting-led: 5 sent. Personal opening: not sent.
    - Question opener: retired, 7 sent.
  - `ql9-nine` has nine live letters: three with 10 or more sent, four with 1–9, two not sent.
  - `ql9-one` has one live letter and one retired.
- **Live dev:** the test account's `seed-ms-1`, which has 3 live letters.

### Unit locks (`src/lib/queryLettersV9.test.ts`, 8 tests)

They cover:

- the order for a mixed set with ties (share, then more sent, then the list's order; 1–9 by sent; unsent last);
- the threshold equalling `EARLY_DAYS_BELOW`;
- all four sentences, including exactly one and exactly two letters at the threshold;
- retired letters excluded, and the card hidden with one letter;
- columns at once by width, the count, and where a press lands.

**Red-before** (`reports/query-letters-v9/unit-red-before.txt`): each of four mutations was planted in `queryLettersV9.ts`, run, and restored byte for byte.

| Mutation | Tests that went red |
|---|---|
| M1: ties by list order only | 2 |
| M2: threshold "more than 10" | 3 |
| M3: card shown with one letter | 1 |
| M4: the "exactly one" sentence never chosen | 1 |

### Page locks (`tests/e2e/queryLettersV9.measure.ts`)

| Lock | What it asserts | Red before (Run A) | Green after (Runs B, D) |
|---|---|---|---|
| QL9-1 | Every segment of the Results bar and the results line has its stage band and edge, and a title. Width within 1px of the pre-v9 baseline (44 segments: 3 sent letters × 2 tabs × 1288 and 1440). | ✘: e.g. full `rgb(42, 58, 82)` against `rgb(185, 201, 218)`; no title. The widths were taken in this run. | ✓ |
| QL9-2 ×6 (`ql9-four` and `ql9-nine` × 1288x650, 1440x900, 900x800) | The card is 32px under the workspace on both tabs, with equal edges within 1px.<br>The sentence and the column order are the fixture's; retired letters are absent.<br>The columns showing at once match `perView(card width)`; no count or arrows when everything fits.<br>Nine letters: "1–4 of 9" with the left arrow disabled, then "5–8", then "6–9" with the right arrow disabled; a column's left edge lands within 1px of the strip's after each press, and back.<br>No sideways overflow; no field, and no button but the names and arrows.<br>Each column's "{m} of {n}" equals the fixture and that letter's Results headline.<br>Clicking a name selects the letter on "The letter" tab with the workspace's top in view. | ✘ ×6 ("the card shows with two or more live letters") | ✓ ×6 |
| QL9-3 | With one live letter (plus one retired), there is no card. | ✓ (correctly: there was no card before) | ✓ |
| QL9-LIVE ×2 | Deployed dev, read-only, 1288x650 and 1440x900: the colours of 8 segments, the card's place, edges and read-only state, no overflow, figures equal the Results headline. | — | ✓ ×2 |

Run A built the pre-v9 runtime files (page, ResultsV7, qlv7.css put back to `c242c8af2`, my copies saved and restored). Its log is `runA.txt`.

QL9-3 cannot be red before, because the card did not exist. Its red-before is the unit lock's M3.

### The v7.1 and v7.2 checks (Run B, plus Run D for one case)

These passed:

- QL71-M ×5
- QL71-M2 versions at 1920 and 1440
- QL71-N ×4, QL71-R ×2, QL71-B ×2
- QL72-S/E/T ×2

These were skipped because they need a `_BASE` directory: QL71-M2 qc ×3, QL71-P, QL71-SHOTS ×3, QL72-O ×6, QL72-P. The v7 check that saves a comparable title was not run.

**One red, not from this work: QL71-M2 "versions keeps its margins at 1288".** The Versions page differs from its committed baseline by 7px (Run B and Run D) against an allowance of 4.

- Run E built the pre-v9 runtime files: the same test fails there with **28px**. So it fails on the served line without v9, and the count varies between runs.
- Nothing Versions renders was changed here.

## Screenshots, beside the ref (`reports/query-letters-v9/shots/`)

Each `*-beside-ref.png` has the app on the left and the ref on the right, at the same size.

- `live-4-letters-1288x650-beside-ref.png`, `live-4-letters-1440x900-beside-ref.png`: the page in Live. The ref shows the Phase 3 toolbar and corner tab, which are not built.
- `compare-4-letters-{1288x650,1440x900}-beside-ref.png`: the card with four letters.
- `compare-9-letters-{1288x650,1440x900}-beside-ref.png`: the card with nine letters ("1–4 of 9" and the arrows).
- Not taken, because Phase 3 is not built: the Retired view and the open order menu.
- The ref's sample data differs from the fixture's (different names and figures), so its sentence and columns differ in content, not in form.

## Decisions for Nick

1. **When Submission packages v64 reaches dev, shall I build Phase 3 on top of it?** Recommendation: yes, as its own pass. That covers the toolbar above the list, the corner tab, the Retired view and the comparison card's Live switch. It reuses v64's parts and proves Packages pixel for pixel, as the brief lays out.
2. **The card's band is `--ql7-blue` (`#d3deea`, STAGE_COLOURS.full.bandRequested, the "With you" band used by "The letter"'s first card), not the ref's `#d5dde8`.** Keep the token? Recommendation: keep it. The two differ by less than 3 per channel, and `#d5dde8` is not a colour the app has anywhere.
3. **Submission packages' open-package bar (`Pk63Open`) still paints the old navy/grey groups**, while its chart and every Query letters bar now use stage colours. Repaint it with `ResultSeg`? Recommendation: yes, a one-line change, but in the Packages pass (this brief forbade touching Packages).
4. **`GROUP_STAGE` lives in a Packages component and Query letters now imports it from there.** Move it to `lib/queryLetters` beside `RESULT_GROUPS`? Recommendation: yes, in the same Packages pass, since moving it edits `Pk63Chart`.
5. **QL71-M2 "versions at 1288" is red on the served line without v9** (28px in Run E). Re-take the committed Versions baseline (`QL71_VBASE_WRITE=1`) on the current line? Recommendation: yes. A moved page differs by thousands of pixels; this is antialiasing that changes between runs.
