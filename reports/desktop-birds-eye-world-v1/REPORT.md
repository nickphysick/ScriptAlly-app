# Desktop Birds-eye world v1: the phone's world on the desktop Query Centre

Branch `desktop-birds-eye-world-v1`, cut from `origin/dev/…-qc1725-pol11` (3969b67a2, what dev served at the start). Pushed, **not merged**. Desktop only (≥768px).
Ref: `design-refs/desktop-birds-eye-world-v3.html`, sha256 `b7070813…0c4d` (matched; enrolled in `.refhashes.json`).

**Dev:** https://scriptally-dev.web.app serves `index-BWytkkWY.js`, built from `dev/bew33-clr13-qc1722-pqs1-qc1723-bfl1-nav1-qc1724-ta1-pol1-tnd1-qc1725-pol11-tnd2-dbw1` (ec741d647). That is this branch merged onto the line dev was serving when I deployed (To-do nudge desk v2, `…-pol11-tnd2`, `index-CUj838Y1.js` from 713a3ff26).

## False premises, and what had moved

1. **The ref was not in `design-refs/`.** It was in `~/Downloads/desktop-birds-eye-world-v1-pack.zip`. The hash matched, so I copied it in.
2. **The phone's rules were already shared code.** Groups and sort, segments, gone quiet, marks, news, one-liners, filter, search, replay clock, recap and timeline steps all live in `src/lib/birdsWorld.ts`, which is pure and imported by the phone. Only the rows adapter and the recap's share were still inside phone components; I moved both out unchanged.
3. **The current desktop Birds-eye was `QcBirds150`** (navy band, All / 6W / 3M / 6M, crosshair, italic hint, day numbers running backwards). It is still mounted on the page's non-desk branch of `Queries.tsx`; the desktop no longer mounts it.
4. **Dev moved during the session.** It started on `…-pol11` (`index-BVKPIF2R.js`) and moved to `…-pol11-tnd2` (`index-CUj838Y1.js`) while I worked. I checked that line rebuilds to the same bundle apart from its release stamp, then deployed a merge onto it.
5. **"200% zoom" of a 1440 screen is a 720px page, which is the phone layout.** So I measured 200% of a 1920 screen (a 960 × 540 page).

Recon (Step 0):
- Gone quiet is set in Settings › "A query goes quiet after" (`AccountSettings`, `clock.quietWeeks`).
- The phone reads it with `useV3Data().quietWeeks`. The desktop reads the same value with `quietWeeksOf(currentUser)` (`qcQuietWeeks`).

## Gates

| Gate | Baseline (3969b67a2) | Final |
|---|---|---|
| tsc (8 GB heap; at the default heap it runs out of memory) | exit 0 | exit 0 (branch, and the dev merge) |
| `vite build` | exit 0, no warnings | exit 0, no warnings; `build:dev` exit 0 |
| Vitest | 10 files red in a fresh worktree, all from `functions/node_modules` missing; with it symlinked, those pass | Full run: 3 locks red, all fixed and re-run green (see below). Touched specs on the dev merge: 81 files, 1060 passed |

The three locks the full suite caught:
- `marketingTokens`: my stylesheet named font families directly. It now uses the tokens.
- `dates`: a short month was built outside `lib/dates`. It now goes through `dayMonth`.
- `stageColours`: this lock read the removed desktop `barFill`. I repointed it to DeskBirds' inline bands.

## Commits

| Commit | What |
|---|---|
| a12f06785 | Shared-logic lift: `bwRowsFromQc` and `dayState` into `lib/birdsWorld`; `lib/shareCardImage`; the phone calls both |
| 90f2c4f10 | The desktop world: all four phases (DeskBirds, lib/deskBirds, CSS, toolbar trim, Queries wiring, decisions, ref) |
| (this commit) | Locks `tests/e2e/deskBirdsWorld.measure.ts`, screens, this report |

⚠️ **This is not one commit per phase, as the brief asked.** The four phases were built as one component and verified together. Splitting it afterwards would have meant committing intermediate versions that were never run. Escalated rather than faked.

## Measurements (rendered, emulator harness, `npm run e2e:emu`; 6 / 6 green on the branch and on the dev merge)

**DBW-0 — population (proved before anything is asserted on it).**
- 88 queries in all four groups: Needs action 61, Within their window 3, No reply date yet 6, Closed 18.
- 46 past their reply date, 38 gone quiet, 6 with no reply date, 2 offers, 15 passes.

| Lock | 1440 × 900 | 1280 × 800 |
|---|---|---|
| DBW-1: sheet top → first row (≤150) | 132 (band 56 + ruler 32 + heading 44) | 132 |
| DBW-2: All bar / row pitch / name columns | 16 / 24 / 0 | 16 / 24 / 0 |
| DBW-3: today line x (pill · 4 headings · line), gaps down the world | 1208.14 everywhere; 0 gaps in 131 samples; also 0 with a heading stuck | 1071.05; 0 gaps in 106 samples |
| DBW-4: sideways scroll at All (scrollWidth / clientWidth) | 1272 / 1272 | 1112 / 1112 |
| DBW-5: cursor chip at three x positions | Sat 21 Feb, Tue 21 Jul, Thu 17 Dec, each equal to the day under the cursor | same |
| DBW-6: today scrolled out at Weeks | "Today →" shows; clicking it brings today back, and it hides | same |
| DBW-7: Months / Weeks row and bar | 34/22 with names, no agency · 48/32 with the agency | same |
| DBW-13: level switch keeps its anchor day | Months −81.22 → Weeks −81.21 | −85.51 → −85.50 |
| DBW-9: peek | 5 steps, last "No send-by date yet"; one filled button, "Open query card"; Escape closes | same |
| DBW-10: sheet on screen, band clear of the toolbar | Sheet 254 → 868 (port bottom 892); band top 254 ≥ toolbar foot 244; hawk on top | 254 → 768 (port 792) |
| DBW-8: 200% (960 × 540) | Band overflow 0, nothing clipped, sheet 420px | |
| DBW-11: arrival | Runs, then ends (`data-arrival=done`, no arrival classes left). Reduced motion: never runs | |
| DBW-12: layers | Filter With you: 16 counted = 16 shown, chip and dot. Key: 12 rows; Escape closes. `/` focuses search. Typing "Elinor Hale" flies to that agent's first open query, inside the view. Replay ends on the recap ("88 queries sent over 954 days · 24 asked for more · 2 offers · 68 still open · 15 passes") | |
| Page errors | none | none |

**Red-before.**
- `DBW_MUTATE=headline` hides the headings' piece of the today line. DBW-3 went red: 11 gaps, each hit `DIV.dbw-gh`.
- Restored, it is green.

**Real faults the locks caught on the way:**
- DBW-3: each heading's hairline cut the today line for 1px. The heading's piece of the line now sits above the hairline.
- DBW-10: the first sizing let the stuck toolbar cover the navy band. On arrival the page's collapsed header appears and moves the toolbar down. The sheet is now sized from the toolbar's *measured* stuck foot, after the arrival scroll.

**Screens** (this folder):
- Before: `before/before-{all,6m,3m,6w}-1440.png`.
- After: `all-`, `months-`, `weeks-`, `cursor-`, `peek-` and `page-` at 1440 and 1280; `key-1440`, `replay-1440`, `recap-1440`, `zoom200`.

## Decisions taken that the brief did not spell out (say if any is wrong)

- **The filter rail and the applied-filters row hide in Birds-eye**, and the sheet takes the list column's full width.
  - Birds-eye draws every query the page is scoped to: the shell's search plus the manuscript.
  - Its own filter is in the band.
  - The toolbar search flies to a row; it does not narrow the rows.
- **Arrival scrolls the page until the toolbar sticks**, so the whole fixed-height sheet is on screen. On a 900px screen the page header otherwise leaves under 420px for it.
- **Switching level from All keeps the day at 72% across**, as the ref's `setLv` does. That day is not today, so from All a level switch can leave today just off screen. The "Today →" chip and the target button bring it back.
- **Hawk:** the existing Birds-eye hawk head (`/images/qc/be-hawk-head.png`) sits in the disc.
- **Share:** the phone's html2canvas route. It shares the picture where the browser can, otherwise downloads it.
- **No-date bars:** the phone's `ndRow` look, a Queried-colour bar to today, then a dashed tail fading out.

## Deferred and escalated (not left in comments)

1. **The old desktop timeline's e2e measures** (`tests/e2e/qc150*.measure.ts`, `qc151`, `qc1501*`, parts of `qc153`/`qc172`) measure a view the desktop no longer mounts. They will go red on the next full e2e run. They need retiring or repointing (Nick's call).
2. **`QcBirds150` and its CSS stay** only for `Queries.tsx`'s non-desk branch. Whether that branch is reachable at all (phones render `QueriesV4`) is unverified. If it isn't, QcBirds150, qcv150.css and lib/qc150's Birds-eye groups can go.
3. **"Since you last looked" is not measured on the desktop.** The harness has no "last opened" stamp, so the pill does not show there. Its rules are the phone's `changes()` (unit-locked). Its desktop render and its "Show me → Done" glow need a seeded stamp in a later measurement.
4. **The grow-in itself is not measured frame by frame.** Only its states are (starts, ends, never under reduced motion).
5. **Phone e2e suites were not re-run.** See the next section for what proves the phone unchanged.
6. **200% zoom:** the band and controls fit, but the 420px sheet floor is taller than the 540px page leaves. The page scrolls to show its foot.

## Phone files touched, and proof their output is unchanged

| File | Change | Proof |
|---|---|---|
| `components/phone/birds/bwRows.ts` | Body moved to `lib/birdsWorld` `bwRowsFromQc`; `bwRowsOf` calls it | `src/lib/deskBirds.test.ts`: `bwRowsOf(qs)` deep-equals the old body, run verbatim on the same fixture (8 rows, open and closed) |
| `components/phone/birds/BirdsWorld.tsx` | Recap share body moved to `lib/shareCardImage` (same code, same file name and title) | Code identical by diff; phone unit suites green (`birdsWorldSmoke`, `drawWorld`, `firstLook`, `birdsWorld.test`) |
| `components/phone/birds/BirdsSheets.tsx` | `KEY_STAGES` exported | No behaviour change |
| `lib/birdsWorld.ts` | Additions only (`bwRowsFromQc`, `dayState`) | Existing functions untouched by diff |

## Worktrees

- `ScriptAlly-dbw1` (this branch): committed and pushed; removed at wrap-up.
- The scratchpad deploy/base checkout: removed at wrap-up.
