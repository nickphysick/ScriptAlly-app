# Dashboard chart: first point v1 — report

Branch `dashboard-chart-first-point-v1`, cut from `79f9d61dd`. That is the tip of `dev/line-tdv11-atf3-fd1-vv7`, the line dev was serving (`index-CuSmYxVN.js`).
Ref: `design-refs/dashboard-first-days-v1.html`, sha256 `57d556713b097f92b0c935dafce9f0dfbc7c88aaf3780f24a037d9f607cb4454` (matched). `chartEmpty` exists on the base. Neither red gate tripped.

## False premises (first)

1. **Dev was not serving `dev/line-tdv11-atf3-fd1` / `index-ePlY_frN.js`.** Versions v7 had been merged over it as `dev/line-tdv11-atf3-fd1-vv7` (`79f9d61dd`, `index-CuSmYxVN.js`). I cut from that.
2. **"Ready with one query" does not show the first point.** `chartEmpty` says "first" only under **two days** on the record (`sparse`: the daily ledger has fewer than two rows). That means the first query was sent **today**. The harness's one-query account (`ready-query`) was sent yesterday, so `chartEmpty` returns null for it and, under "no new rule", it gets the ordinary chart: one week, the "Today" circle. I added `first-today` (one query sent today) to measure the first point. Whether the first point should last longer than its first day is **for Nick**.
3. **"Delete the now-dead OneScreenChart reading … only if nothing else imports OneScreenChart": something does.** `Dash2Active` imports `activeTitle` from it. So OneScreenChart and its reading stay, listed below. The component itself is still mounted by no route.
4. **"The 1280 band overlap": it happens at 1512 too.** At 1512 in Active the title ends at 733 and the pill starts at 731, on one-query and six-query accounts alike (table below).
5. **"Add materials→" came from no label.** Every label was already written "{label} →". With you's focus button put " →" in an `inline-block` span (`.d2-ar`, dash59.css's hover nudge), and a space that opens an inline-block collapses.

## Step 0, item by item

1. **Who reads the chart's empty treatments.**
   - `FIRST_POINT`, `BETWEEN`, `BETWEEN_HEADROOM` and `chartEmpty` were read only by `OneScreenChart.tsx`.
   - No route mounts `OneScreenChart` (`F1Queries` names it only in a comment, and nothing mounts F1Queries).
   - `Dash2Active` imports `activeTitle` from the same file.
   - `chartEmpty`'s rule (lib/dashFirstVisit):
     - **null** when there are no queries or `activeCount` is null.
     - **"between"** when `activeCount === 0 && undatedCount === 0`: every query closed and none waiting undated. Its mark is "All closed · {latest close}".
     - Otherwise null unless `sparse` (under two days of data).
     - **"first"** when sparse: the earliest dated query, "Queried {agent}" over "{agency} · {d MMM}" (the agency is dropped when it repeats the name), and four week labels from its date.
2. **The overlap, measured on the unfixed build** (`before/ledger/card.json`, 120 readings, 19 failing). Band = the band's width; title = the title text's right edge; pill = the pill's left edge (viewport px):

| Account | Size | Mode | Band | Title right | Pill left | |
|---|---|---|---|---|---|---|
| ready-week | 1280 | Active | 447 | 653 | 594 | overlaps by 59 |
| ready-week | 1280 | Sent | 447 | 635 | 601 | overlaps by 34 |
| ready-week | 1280 | How it's going | 447 | 634 | — | no pill in this mode |
| ready-week | 1512 | Active | 545 | 754 | 731 | overlaps by 23 |
| ready-week | 1512 | Sent | 545 | 732 | 738 | clear by 6 |
| ready-week | 1512 | How it's going | 545 | 731 | — | no pill |
| ready-query | 1280 | Active / Sent | 447 | 635 / 617 | 594 / 601 | overlaps |
| ready-query | 1512 | Active | 545 | 733 | 731 | overlaps by 2 |

   The title is `white-space: nowrap` in a `min-width: 0` row, so the row squeezes its box and the pill is drawn over the text.

3. **Coming up is mounted** (`Dash58.tsx:713`, `cu1/ComingUp`). Its title is "Expected back" because Dashboard "With you" + "Expected back" v1 (29 Nov, `1b8624b66`, ref dashboard-with-you-expected-back-v4) renamed it (`CU_TITLE`) and gave it one job: replies still inside their window. The first-days ref predates that. Nothing was changed here.
4. False premises: above.

**Baseline** (before any edit): tsc 0; `vite build --mode development` clean; Vitest 1 failed (`todoNudgeClosePhase6` › "Analytics reads the derived tasks…") / 14347 passed / 3 skipped.

## Per phase

| Phase | Commit | Files |
|---|---|---|
| 1 · the first point | `3203304fc` | v2/Dash2Active.tsx, v2/dash2Active.css, v2/chartFirstPoint.test.tsx (CFP-1) |
| 2 + 3 · the band; the arrow | `149afad27` | v2/Dash2Active.tsx, v2/dash2Active.css, v2/Dash2Next.tsx, fd1/StartCard.tsx, todo/ws/WsSetUp.tsx, lib/setUp.ts, chartFirstPoint.test.tsx (CFP-2), fd1SetUpLocks.test.tsx (L6), fv2PartB and fv2PartC (re-pointed) |
| measure | the commit after `149afad27` | tests/e2e/seedFd1.mjs (+ first-today, all-closed), tests/e2e/dashChartFirstPoint.measure.ts, this report, docs/decisions/dashboard.md |

**Phase 1.**
- Dash2Active computes `sparse` from the daily ledger, exactly as OneScreenChart did, and asks `chartEmpty`.
- **first:** instead of the line it draws:
  - fv1's head, `FIRST_POINT` ("Your first query is out." / "We'll keep the tally here as you send more.");
  - a baseline;
  - one navy point at x = 30 (the ref's), 18px over the baseline;
  - beside the point, "Queried {agent}" (600, ink) over "{agency} · {date}" (muted);
  - the four week labels in Sent's quiet ink, because there is no navy fill behind them.
- **between:** `BETWEEN`'s head over the ordinary line, with the scale's top at `BETWEEN_HEADROOM` (1.6×) so the plateau sits under the words.
- The band's title ("1 active query") and toggle are as built, and Sent and How it's going are untouched.
- fv1's `max-height: 819px` rule hid the head's second line; it was written for the one-screen chart's shrinking plot. It is held off inside this fixed 270px plot, because at 1280×800 it would have hidden "We'll keep the tally…".

**Phase 2.**
- The band measures whether title + pill + toggle fit on one line. It reads the title's `scrollWidth` (its full text however squeezed), the pill and the toggle, plus two gaps, against the row's width.
- It re-measures on a `ResizeObserver` (the row, the title, the pill) and once fonts are ready, never at a breakpoint.
- The result goes in `data-pill`. "under": the row wraps, the toggle keeps line one on the right, a zero-height full-width break follows, and then the pill sits directly under the title. The band grows from 64px to 85px.
- The same in all three modes. In Sent at 1512, "1 this week" fits, so it stays beside the title (`pill beside`). The measurement decides, not the mode or the width.

**Phase 3.**
- `setUpGoLabel(label)` (lib/setUp) is the one source of "{label} →". The arrow and its space are one string, so no element edge can swallow the space.
- It is used by the start card's button, With you's set-up focus button and rows, and the To-do pile's chips and the desk's filled button.
- The focus button loses the arrow's 4px hover nudge, which lived on that span. **For Nick** if that nudge is wanted back: it would need the space outside the span.

### Measured (emulator, through the slot; `ledger/card.json`)

**120 readings, 0 failing** (before the fix: 120 readings, 19 failing; the same file, `before/ledger/card.json`):
- **Accounts:** `first-today`, `ready-query`, `ready-week`, `all-closed`.
- **Sizes and modes:** 1280×800 and 1512×982; Active, Sent and How it's going.
- **C1:**
  - the pill's box never intersects the title's;
  - the toggle never meets the title;
  - every band child sits inside the band, with no row overflow;
  - document overflow ≤ 0.
- **C2:**
  - `first-today`: the head (kind first, both lines word for word), the point, the label "Queried Rosalind Achebe / Achebe & Lowe · 3 Dec" and four week labels; no line, no week dots; title "1 active query".
  - `ready-week` and `ready-query`: the line and week dots; no head, no first point.
  - `all-closed`: the "between" head ("Between rounds." / "All 6 queries are closed. …") over the line.
- **Populations:** every account at both sizes was read; the pill is present in 12 of the 24 mode readings: 10 under the title, 2 beside it.

After the fix, at 1280 (Active and Sent) and at 1512 (Active on all three accounts with a pill, and Sent on ready-week) the pill sits at the title's left, one line down (top 440 against the title's 407). Shots: `shots/{first-today,ready-query,ready-week,all-closed}-{1280,1512}.png`, plus `shots/phase3-with-you-1280.png` ("Add materials →"). The pre-fix shots are in `before/shots/`.

The first-days measurement (`dashFirstDays.measure.ts`) was re-run in the same run because Phase 3 touched its buttons: 11 tests passed, 328 readings, 0 failing. Its shots were put back as committed, so that report still shows its own run.

### Locks, each red before green (`red-before` below)

| Lock | Break applied | Red |
|---|---|---|
| CFP-1 the first point only for `kind: "first"` (chartFirstPoint.test.tsx; one account of each kind rendered) | `const first = fv as any` (drawn for any chartEmpty result) | "between: Between rounds, and no first point" |
| CFP-2 the band measures (ResizeObserver on the row decides `data-pill`) and "under" wraps the row | the wrap rule removed from dash2Active.css | "'under' wraps the row…" |
| C1 the pill never overlaps the title at 1280 (rendered, e2e) | the unfixed build (Step 0's run) | 9 C1 readings, at 1280 and 1512 |
| FD1-L6 every set-up button label has its space inside one string | With you's focus button back to `{link}<span class="d2-ar"> →</span>` | L6 |

Each break was applied in this worktree, the locks run, and the file copied back from a backup. 16 of 16 passed after the restore.

## Gates

- **Phase 1:** tsc 0; dashboard specs + dashFirstVisit 329 passed.
- **Phases 2 + 3:** tsc 0; dashboard, todo and setUp specs 1262 passed / 3 skipped. One wider touched run (dashboard, todo, lib, src/test) found fv2PartB and fv2PartC asserting the bare label; they were re-pointed before the commit.
- **Final:** tsc 0; `vite build --mode development` clean; full Vitest 1 failed (the baseline Phase 6 test) / 14354 passed / 3 skipped. That is the baseline plus 7 new tests.

## Decisions for Nick

1. **The first point lasts one day.** Per `chartEmpty`'s rule, a query sent yesterday already gets the ordinary chart (one "Today" circle). Widening it, say to "one query on the record", would be a new rule. The brief baked "no new rule", so this is your call.
2. **Between rounds keeps the ordinary chart's "Today" circle, holding 0**, at the end of the plateau, as built. The old chart's "All closed · {date}" mark was not ported: the brief named the headline, line and plateau only.
3. **With you's set-up button lost the arrow's hover nudge** (Phase 3).
4. **OneScreenChart stays** (Dash2Active imports `activeTitle` from it). Moving `activeTitle` into lib would let the whole unmounted component and its readings go.

## Deferrals (owner)

- **OneScreenChart's retirement** (Claude, a cleanup pass once Nick agrees): move `activeTitle` out, then delete the component and fv1's `.fv1-first*` / `.fv1-closedmark` CSS.
- **The "Today" axis label sits under the 0 circle in Between rounds at 1512.** That is the live chart as built and was not touched (Claude, with the chart's next pass).

## Branch, dev, worktree

- Branch `dashboard-chart-first-point-v1`, pushed.
- Dev: `dev/line-vv7-atf31-cfp1` → `index-BnYbvoO2.js` at https://scriptally-dev.web.app (served `release:"cd3b96a78"`, matching the build).
- **Dev moved during this session too.** It went from `79f9d61dd` to `dev/line-vv7-atf31` (`cae074340`, After testing fixes v3.1 over my base), so this branch was merged onto that line as the branch above. There was no file overlap and no conflict. Gates on the merged line: tsc 0; full Vitest 1 failed (the baseline Phase 6 test) / 14356 passed / 3 skipped. The next dev deploy builds on `dev/line-vv7-atf31-cfp1`.
- Worktree `/Users/nickphysick/ScriptAlly-dcfp1`: removed at the end of the session.
