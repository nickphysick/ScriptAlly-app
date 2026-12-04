# Comparable titles v51 — proper covers, white cards, the Scout's preview (4 Dec 2026)

Branch `comps-v51` (pushed), cut from the line dev served at the start, `dev/line-…-qrd1-cv46-mov1-qlh1` at `c68a39a12`
(`index-lj9pFgO2.js`), which carries comps v46 through `e967df9e1`. Design reference:
`design-refs/comps-v51/comparable-titles-v51.html`, SHA256 `f8cc4c16…a0b2cf76`, verified and committed alone (`02ad55afc`).
Prod: untouched.

## 1. False premises and things the brief did not say

1. **"Extend … CompsScoutRail" — the page does not render `CompsScoutRail`.** That file is the v2 "coming soon" rail; no
   route mounts it, and only two old tests (`compsV2.test.tsx`, `compsWiring.test.ts`) import it. The Scout on this page
   is drawn by `CompsDesk46` (its `cp46-side` column), so that is what v51 extends. `CompsScoutRail.tsx` is untouched.
2. **The ref gives the drawer head and podium covers no edge and no shadow.** Its v51 block zeroes every jacket's shadow
   (`body.cs-plain .jk{box-shadow:none}`, which beats the older `.hdr-head .jk,.pcard .jk` shadow on specificity) and
   puts the 1px edge and soft shadow only on `.ct` and `.spv` covers. The brief says a cover is shown with "radius 2, a
   1px edge and a small soft shadow", so the app draws every cover that way, everywhere. Difference reported, not ruled.
3. **"The same wash as a library card" in the Scout.** The ref draws the Scout's wash taller and stronger than a card's
   (`.spv>.ct-wash` 210px at 50%, against the card's 170px at 30%). The ref is the oracle, so the Scout has the ref's
   values. Say if it should match the card's.
4. **"White pills with a navy tick box" in the Scout.** The ref's Scout pills are near-white (`#fdf7f3`, edge `#ecdcd2`),
   not the card pills' white. Ported as the ref has them.
5. **"Shares 9 of 10".** True of the example against the v46 fixture's manuscript (Murphy's Day Out). The figure is
   matched live against the writer's own manuscript, so on another book it reads differently, as it did in v46.
6. **Phase 2's Scout size (120 × 180)** landed in Phase 4, with the Scout's new layout; in Phase 2 the old example row
   would have had a 120-high cover in a 60-high row.
7. **A v46 flake, not v51's.** On one run of v46's spec, L10 read "2 queries" at 1366 where the fixture says 3. The
   reminder is untouched by v51 and the same reading passed at 1680 in that run and at both sizes in the next. Noted,
   not chased.

## 2. Gates, baseline against final

Baseline, recorded before any edit, on a clean checkout of `02ad55afc` (the reference commit; no product code changed):

| Gate | Baseline | Final (`6c6638313`, `git diff --name-only HEAD` empty) |
|---|---|---|
| `tsc --noEmit` (8 GB heap) | exit 0, no output | exit 0, no output |
| `vite build` | exit 0; no error or warning lines | exit 0; no error or warning lines |
| `vitest run` | 1038 files: 3 failed, 1035 passed; 14421 tests: 3 failed, 14415 passed, 3 skipped | 1039 files: 1 failed, 1038 passed; 14434 tests: 1 failed, 14430 passed, 3 skipped |

The baseline's three reds, none in this page's code:
- `src/lib/todoNudgeClosePhase6.test.ts` ("Analytics reads the derived tasks before any stance"). Red in both runs.
- `src/test/statusMarksV3Sources.test.ts` (SM3-8, 11 s). Red in the baseline only; it reads to me as a timeout under load.
- `src/components/todo/ws/todoJourneys11.test.ts` ("the waited words", 5 s). Same: baseline only, looks like a timeout.

The final run has one red, the first of these. No worse than baseline. The 13 new unit tests are in `comps51.test.tsx`.

## 3. Commits

| Phase | Commit | Paths |
|---|---|---|
| Step 0 | `02ad55afc` | `design-refs/comps-v51/comparable-titles-v51.html` (alone) |
| 1 · banner and toolbar | `baa7775df` | `comps46/comps46.css` |
| 2 · covers and the typed jacket | `7315ae155` | `comps46/marks46.tsx`, `comps46.css`, `CompCard46.tsx`, `CompDetail46.tsx`, `CompsPodium46.tsx`, `CompsDesk46.tsx`, `CompForm.tsx`, `comps51.test.tsx` |
| 3 · cards | `bff784511` | `marks46.tsx`, `comps46.css`, `CompCard46.tsx`, `comps51.test.tsx` |
| 4 · the Scout | `30d736a64` | `CompsDesk46.tsx`, `comps46.css`, `comps51.test.tsx` |
| 5 · measure | `53d549441`, then fixes `c644c0c1d` (M1 reads the laid-out size: the podium's own tilt swelled the bounding box), `d64524c9c` (M8's fault reaches 1100), `426cea934` (M6 waits for the snackbar) | `tests/e2e/comps51.measure.ts`, `tests/e2e/comps51Mutate.mjs` |
| M9 | `6c6638313` | `tests/e2e/comps46.measure.ts` (L7 skips the wash) |
| report | this commit | `reports/comps-v51/` |

Component paths are under `src/components/manuscripts/`. Phase 5 took four commits rather than one. Each fix was to the
measure, never to the page, and each came from reading a red.

## 4. Step 0 recon

- **The page on this line is v46.** `comps46/` is present and `ComparableTitlesPage` renders `CompsDesk46`; the line's
  head is `c68a39a12`, which contains comps-v46 through `e967df9e1`.
- **How `Cover46` drew a cover.** The uploaded thumbnail, or a blank white cover-shaped panel with the kind icon,
  tilted spine shading included. Its uses and sizes before v51 → after:

| Place | Before | After |
|---|---|---|
| card | 58 × 87 | 84 × 126 |
| Scout's example | 40 × 60 | 120 × 180 |
| detail drawer head | 44 × 66 | 48 × 72 |
| podium card | 46 × 69 | 52 × 78 |
| add/edit drawer preview | 64 × 96 | 64 × 96 (unchanged) |

- **`SCOUT_EXAMPLE`.** "Harbour Lights Out", Tess Cavanagh, Sceptre, 2025. A constant with **no cover image**, so it
  shows the typed jacket.
- **The v46 harness.** Of its readings, only L7 depended on what v51 changes: its check that nothing in a card runs
  outside it now meets the wash. L9 reads `[data-cp="cover"] img`, which the wash does not carry. L5's "a share pill is
  white" is about the pills, which are unchanged. No reading read the card's ground or the Scout's contents.

## 5. The locks

Every lock was run red first, in the same run, with its fault (`CP51_PROVE=1`; the faults are in
`tests/e2e/comps51Mutate.mjs`). That run took 317 readings and **every lock went red under its fault at 1680×1000,
1366×768 and 1100×900** (`reports/comps-v51/readings-prove.json`). Its one plain red was M6's snackbar at 1100, read
800 ms after the click. That led to the `426cea934` fix, and on the next run all were green: **160 readings, 0 failed**
(`readings.json`, screenshots `page-*.png`).

| Lock | What it reads | Fault that turned it red | Result |
|---|---|---|---|
| M1 | a card's cover 84 × 126 with no transform on it or its picture, for The Tidewater Line with a cover (uploaded through the page) and Kestrel Hour without; the Scout's example 120 × 180; the podium 52 × 78 and the drawer head 48 × 72, both showing the stored URL | the v46 tilt put back on a card's cover | green, 3 sizes |
| M2 | all six comps show the aria-hidden typed jacket with their own title, on one of the five cloths; no cover anywhere draws neither picture nor jacket; no `.is-none` | the jacket hidden | green. Unit half red first: the hash seed 7 → 11 turned 2 of 6 red |
| M3 | Tidewater (book) 10 segments, 9 filled; Last Crossing (film) 8, 6; Kestrel 10, 5; all aria-hidden; navy and pale | one segment removed | green. Unit half red first: every segment filled turned 2 red |
| M4 | a real mouse click 40 px in from the right, 110 px down Blank's card, inside its 170-high wash, opens Blank's drawer | the wash given clicks and lifted above the content | green |
| M5 | "Add details" on Blank and Bright Water: ≥ 24 × 24, navy, 32 high; it opens the edit drawer with the genre field focused and in view | the button shrunk to 18 high | green |
| M6 | the two pictures hold nothing focusable and sit inside `aria-hidden`; neither is in the Scout's accessibility tree (Playwright `ariaSnapshot`) but the real button is; six Tabs from "Add a comp →" reach "Tell me when it's ready" and never a picture; pressing it gives "We'll let you know" and today's snackbar; pressing it again puts it back | "Add to my library" made a real button and the group un-hidden | green. Unit half red first: a `<button>` turned 2 red |
| M7 | nothing in a card or the Scout runs outside it (the wash excepted); no text clipped outside a jacket; no sideways scroll; rows equal height; the column 392 at 1680 and 1366, under the library at 1100 | a by-line forced to 900 px on one line | green |
| M8 | at 1680 × 1500 the column fits under the slim header, `data-pin="1"`, and stays at its sticky top after a 700 px scroll; at 1366 × 768 it does not fit, `data-pin="0"`, and moves up with the page; at 1100 it is `static` | the pin read backwards (and pinned below 1160) | green |
| M9 | v46's L3–L10 on v51 | each lock's own v46 fault | see below |

**M9.** Run unchanged against v51 first (`m9-v46-red-before.json`), L7 went red at every width, at both sizes. The
wash's spans are meant to be wider than the card. One reading changed: L7 now skips the wash's subtree, and the cover
and its jacket are still checked. It was then run with `CP46_PROVE=1`: **232 readings, 0 failed, and L3–L10 each red
under its fault at 1366 and 1680** (`m9-v46-prove.json`). v46's own `reports/comps-v46/readings.json` was put back
after each run, so this branch does not change it.

**Proved only on the emulator.** Dev has no file storage, so every state with an *uploaded* cover was proved on the
emulator alone:
- the picture on the card;
- the picture in the wash;
- the picture in the drawer head and on the podium;
- `loading="lazy"` with the same URL as the cover.

Dev shows the typed jacket only, which is the same in both places.

## 6. Un-ruled decisions, for Nick

These are built as the designer had them:
1. The wash of colour behind each cover is on. On cards it is 170 high at 30%; in the Scout it is 210 at 50%, as the ref has it.
2. A comp with no cover shows the typed jacket, its cloth colour picked from the title (the ref's `hsh` over its five colours).
3. The share meter sits beside "Shares x of y".
4. The Scout column is 392 wide (348 below 1200) and scrolls with the page when it is taller than the window.
5. The Scout's example shows the typed jacket, because `SCOUT_EXAMPLE` has no cover image.
6. The three lines under the Scout's preview: "Looks through books, films and TV from the last five years", "Checks
   every find against your manuscript", "You choose what joins your library".

There are also two of mine, from §1 items 2–4:
- Every cover has the 1px edge and the soft shadow, the drawer head and podium included, although the ref leaves them
  bare there.
- The Scout's pills are the ref's near-white, not the card pills' white.

## 7. Where the app and the ref differ

- Colours: the ref's literals, where the app has no token for them: the blush, `#4d3f38`, `#e8e0d5`, the meter's
  `#e7dfd4`, the Scout's `#ecdcd2` and `#fdf7f3`.
- Faces are read from the app (`--sp-type`, `--sp-serif`), never named.
- The navy is v46's `#2a3a52`.
- The toolbar menus' focus ring is the search field's 2px ring, which the ref does not draw.
- The card's focus ring is drawn inside its edge (`outline-offset: -2px`), because the card now clips its wash.

## 8. Deferred

- `CompsScoutRail.tsx` (the v2 rail, rendered by no route) is untouched. Whether to delete it is outside this brief.
  Owner: Nick, at the next comps clean-up.
- The uploaded-cover states on dev wait for dev file storage, which Nick ruled stays off. Owner: Nick; the first check
  is due at the first prod deploy of comps (see `reports/comps-v46/REPORT.md` §8).

## 9. Dev

Deployed hosting only, from a clean checkout of the pushed tip `6c6638313`. The deploy first checked that dev still
served `index-lj9pFgO2.js` (the `…-qrd1-cv46-mov1-qlh1` line this branch is cut from, so nothing on it is dropped). Dev
now serves **`index-tUx1Z86T.js`**: https://scriptally-dev.web.app/manuscripts/comps. On the pane account it shows
the new banner, the white menus, the Scout's preview with the typed jacket, and a typed jacket on its one comp (The
Tidewater Line). No rules were deployed. Prod is untouched.
