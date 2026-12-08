# Submission packages v67 — Step 0 (recon gate, no edits)

Worktree `../ScriptAlly-pk67`, branch `submission-packages-v67`, cut from
`origin/dev/line-…-pk65-vv12-pk66-vv121` @ 5a727459d (what dev serves: `index-D4unyG1t.js`, checked with curl).
`origin/submission-packages-v66` is an ancestor of that tip: **v66 is on the line.**

## 1. Hash and baseline

- `design-refs/submission-packages-v67/submission-packages-v67.html` came from `~/Downloads/submission-packages-v67-pack.zip`
  (not yet in design-refs/). SHA256 `c4d9ff7e…77002` — matches the brief and the pack's SHA256SUMS.
- Baseline on 5a727459d:
  - `tsc --noEmit`: **0 errors**. ⚠️ Only with `NODE_OPTIONS=--max-old-space-size=8192`; at the default heap tsc dies of
    out-of-memory (exit 134) before reporting. Every gate below uses the 8 GB heap.
  - `vite build`: exit 0, no error or `[WARNING]` lines.
  - Vitest: **1 failed | 14703 passed | 3 skipped** (1058 files). The one red is
    `src/lib/todoNudgeClosePhase6.test.ts › Analytics reads the derived tasks before any stance…`: To-do / Analytics, not
    this page. The gate is "no worse than this".

## 2. What is on the line today

| Part | Where |
|---|---|
| ExplainerCard as the header | `SubmissionPackages.tsx` `<ExplainerCard className="pk65-exh" … art={{ src: HAWK_STANDING_FULL, mirrored: true }} aside={How it works, + New package}>` |
| `pk65-exh` rules | `pk65.css` "Phase 3": v66's break-out hawk (174px, 26px in, bottom 3px), card `margin: 94px 0 0`, `padding-left: 182px`; `@container pk66ws (max-width: 1000px)` → `margin-top: 58px` and the buttons drop. `.pk65-ws { container: pk66ws }`. |
| Hidden h1 | `<h1 className="pk65-sr" data-pk65="h1">{PAGE_H1}</h1>` ("Submission packages"), not drawn on day one or How it works |
| "Your packages" + links | `.pk65-yp` (h2 `YOURS_HEADING`, buttons `liveLink(n)` / `retiredLink(n)`, `aria-pressed`, `data-pk65="view"`) |
| Chart | `Pk63Chart` (packages/v63) with `plotHeight` (lib/packagesV65), styles in `pk63.css` Phase 3 block and `pk65.css` Phase 5 block + the v66 face rules for `.pk63-*` |
| `?tab=tracking` | sets `pending.track`; the layout effect waits for `part("table")` (`data-pk62="table"`, on the chart's section) **and** `collectionsReady`, then `scrollIntoView({block:"start"})` |
| How it works focus return | on leaving: `querySelector('[data-pk65="how"], [data-mex="how"], [data-mph="how"]').focus()`; Escape at `ESC_LEVEL.pageMode`; Back pops the pushed entry |

## 3. Locks and measures that assert the card, hawk, hidden h1, links or chart

| Lock / measure | What it asserts | v67 |
|---|---|---|
| pk65.test "the card is the header…" | ExplainerCard with two buttons, never closed | **replaced** by a v67 lock (title row, no ExplainerCard) |
| pk65.test M2 "heading and line hold one line…" | `.pk65-exh .mex-t` nowrap above 1100 | **retired**: the card is gone |
| pk65.test M3 "only the list is sticky" | the sticky selectors | **stays** (C is the same rule) |
| pk65.test M5 "one view, no tabs" | no tablist in the open package | **stays**, re-pointed if it reads the page (the page now has one tablist, for Live / Retired) |
| pk65.test M8, deep links | `?how=1`, focus return selector, `?tab=tracking` | **stays**; the focus selector gains the new link's probe |
| pk66.test A (card hawk, `mirrored`), A (94 / 58, `pk66ws`) | the card's hawk | **replaced** by v67 hawk locks (flipped in CSS, 104px, in the title row) |
| pk66.test A "HAWK_STANDING keeps its file", the art's hash, "nothing but Submission packages reads HAWK_*" | the files | **stay** |
| pk66.test N8 ExplainerCard untouched | ExplainerCard source | **stays** |
| pk66.test B (typewriter selectors), C (sizes incl. `.pk65-yp h2`, `.pk63-sbs-h`, chart sizes, card sizes) | type rule | **re-pointed**: Special Elite now also on the title h1; the chart and card sizes retired with them |
| pk63Chart.test (all) | the chart | **retired with the chart**, except `GROUP_STAGE` (kept: see §5 F1) |
| packagesV65.test "header card's words", "live and retired links", "the chart's plot" | the card words, `liveLink`, `plotHeight` | **retired** with the code they lock |
| packagesV63.test sort order (`chartOrder`), "the band" (`chartBandLine`) | v63's rules | **stay** (the table reuses both) |
| packagesV63.test labels (`CHART_SORTS`), contents/if-asked (`chartContents`, `ifAskedLine`), axis step | chart-only words | **retired** with the code |
| materialsPageSmoke "populated, nothing sent" (+ sent case) | hidden h1, card words, "1 live", `role="tablist"` absent, chart markup | **re-pointed** to the title row, tabs and table |
| pk65.measure M2 (card), M10 (card's top), D/"?tab=tracking scrolls to the chart" | the card, the chart | M2/M10 **retired** (T1–T3, T5 replace them); tracking **re-pointed** to the table (T9) |
| pk65.measure M1, M3, M4–M9 | margins, sticky list, the open package, day one, How it works, overflow | **stay**; M3/M8 read `data-pk65="how"`/view links — re-pointed to the new controls |
| pk66.measure N2/N3 (card hawk), N4 (face census), N5 (sizes), N7 | the card hawk, faces | N2/N3 **replaced** by T2; N4/N5 **re-pointed** (h1 Special Elite; card and chart sizes gone); N7 **stays** |
| pk63.measure PK63-C chart cases, PK63-S/P | chart | chart cases **retired**; "no %"/sideways **stay** |

The final report lists exactly which were re-pointed after the code is in.

## 4. HAWK_STANDING_FULL and ExplainerCard

- `HAWK_STANDING_FULL` (lib/packagesV43): read in app code only by `SubmissionPackages.tsx`; the other readers are tests
  (`pk43.test`, `pk66.test`). pk66.test's "nothing but Submission packages reads HAWK_STANDING or HAWK_STANDING_FULL" holds.
- `ExplainerCard` (components/materials) is not edited. Query letters, Versions, Comparable titles and the other pages keep
  their calls; this page simply stops calling it. lib/explainerCard's `packages` key stays stored and unread.

## 5. False premises and gaps, first

- **F1 — Pk63Chart is not chart-only.** `GROUP_STAGE` (result group → stage colour) lives in `packages/v63/Pk63Chart.tsx`
  and is imported by `Pk65Open` (the open package's bar) **and by Query letters' `letters/v7/ResultsV7.tsx`**, which is on
  the do-not-touch list. Deleting the file would mean editing Query letters. Built: the chart component and every
  chart-only constant go; `Pk63Chart.tsx` keeps only `GROUP_STAGE` (and its test), so no import elsewhere changes.
- **F2 — "Retired packages are in the table … as they were in the chart."** The chart did not draw every retired
  package: only retired ones that went out (`retired.filter(sent > 0)`). T7 asks for "one row per package including
  retired", and the reference's table draws every retired package. Built: every retired package gets a row. Asked as a
  question in the report.
- **F3 — the harness has none of the measure's named states on one manuscript.** `seed-ms-1` has four packages
  (three live, `seed-pkg-2` retired), every one sent, every one with a letter, and its `activePackageId`
  (`pkg-h22iuu9vx`) names no package, so nothing is in use. No manuscript has exactly one package. pk67.measure therefore
  seeds, with firebase-admin on the emulator only (as dashV22.measure does), one unsent package and one without a
  letter on `seed-ms-1`, points `activePackageId` at `seed-pkg-3`, and puts all three back in the same run. "One
  package" is `seed-ms-1`'s Retired view, as pk66.measure did (one tile, one open package); said so in the report.
- **F4 — the unsent wording has two cases, the data has three.** A package can lack a version but have a letter
  (`needsOf` → "Needs a manuscript version"; the chart said so). The brief gives only "Not sent yet" and "Needs a query
  letter before it can go out". Built as given: no letter → the second; otherwise "Not sent yet". Asked in the report.
- **F5 — "{letter name} · {version name}" with no version.** Many harness packages have no version. The brief gives "No
  letter yet" for a missing letter and nothing for a missing version. Built: the version half is left out when there is
  none (no new words). Said so in the report.
- **F6 — the reference's bar floor is 28 per cent, not 28px** (`width: Math.max(28, sent/max*100) + "%"`). The brief says
  "never shorter than 28px". Built as the brief: `max(28px, share)`.

No data, rules or stored-field change is needed. **Gate passed: go.**
