# Dashboard clean-up v1 — report (3 Dec 2026)

Branch `dashboard-cleanup-v1`, cut from `bd9b64234` (`dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11`, the line dev served: `index-BkaYF2lK.js`, `release:"bd9b64234"`). NOT merged. Desktop only; no phone file touched.

## False premises and surprises

1. **"Right-aligned to the plot's right edge" can never stand on Between rounds.**
   - Before, "Today" was right-aligned to the last week's x, which is 22px inside the plot.
   - The 0 circle is centred on that x; with its 3.5px ring it reaches the plot's right edge (plot right 1111.7 at 1512, ring right 1111.7).
   - A label right-aligned to the edge sits wholly under the circle, so the measured rule always moves it left, to 8px short of the ring, at both sizes.
2. **Moving "Today" left made it meet the date label before it** ("23 Nov" on the one-closed account, at both sizes).
   - The brief did not cover this. The axis already drops labels rather than crowd them (`dateLabels`), so that neighbour now gives way: hidden, still laid out and measured, back when there is room.
   - Only the label directly before "Today", only on Between rounds. On three-closed nothing gives way.
3. **"Nothing overlaps or clips in all three modes" cannot be made true without touching Sent.**
   - In Sent, the one-query account (first-today) has a single week, and its lone "Today" label is anchored at the week's x with no transform. It runs past the plot's right edge at both sizes.
   - Sent is a do-not-touch, so this is left as found. The measurement records it as its own lock ("K1x known"), not as a pass.
4. **"Six queries"** is the harness account `ready-week`: six open queries.

## Step 0

1. **Importers:**
   - `lib/dashPins`: its own test only (src/lib/dashPins.test.ts).
   - `lib/dashChart`: its own test only (src/lib/dashChart.test.ts).
   - No live code, e2e spec or script imported either.
   - tests/e2e/dashV2.measure.ts counts `.os-pin` elements, to assert there are none; that is not an import.
   - Red gate: not tripped.
2. **Between rounds, three-closed, Active, before the fix:**
   - The "Today" label is `span[data-d2="axis"].is-today` in `.d2-axis` (v2/Dash2Active.tsx, dash2Active.css).
   - The 0 circle is `button.d2-wk.is-now`: 36px, `translate(-50%, -50%)` on the last week, with a `box-shadow` ring of 2px white + 3.5px ink.

   | Size | "Today" | circle + ring | Intersect? |
   |---|---|---|---|
   | 1280×800 | 880.3–916.8 × 693.5–709.8 | 895.3–938.3 × 662.3–705.3 | yes, apart 0px |
   | 1512×982 | 1053.7–1090.2 × 693.5–709.8 | 1068.7–1111.7 × 662.3–705.3 | yes, apart 0px |

   The one-closed account read the same.

## Baseline (the branch's base, before any edit)

tsc 0; `vite build --mode development` clean; Vitest 1 failed (Phase 6, known) / 14336 passed / 3 skipped.

## Phase 1 — commit 038db9ebe: lib/dashPins and lib/dashChart retired

- **Deleted:** src/lib/dashPins.ts, src/lib/dashPins.test.ts, src/lib/dashChart.ts, src/lib/dashChart.test.ts.
- **Also deleted:** lib/oneScreen `hermiteCoeffs`. Its own comment said it stayed only because dashChart read it; nothing else does.
- No styles or fixtures belonged to either: no class names, no CSS mentions; one fv1.css comment re-pointed.
- No test was re-pointed: both were tests of the modules themselves, and the live chart has neither pins nor dashChart's geometry.
- Nothing visible changes. Neither module was in the live import graph.

**Lock DCU-1** (v2/dashCleanup.test.ts): the files are gone, and nothing in src/, tests/ or scripts/ imports either.

| Break | Result |
|---|---|
| `export { PLOT } from "…/lib/dashChart"` added to f1/F1Queries.tsx | red: "nothing imports either" |
| dashChart.ts put back | red: "the files are deleted" |

## Phase 2 — commit eb74a611d: the "Today" label clears the 0 circle

Only on Between rounds, in Active (`clearToday`). Dash2Active measures, in a layout effect:
- the label's own box;
- the circle's centre (its `left`/`top`, since it is translated −50%/−50%) and its size;
- its ring, read off `getComputedStyle().boxShadow` by `ringOf` (largest centred spread + blur).

The rule:
- The label starts right-aligned to the plot's right edge.
- If its box comes within 8px (`TODAY_CLEAR`) of the circle's visible box on both axes, its right edge moves to 8px short of the ring.
- The circle never moves.
- If the moved label would come within 8px of the label before it, that one gives way (`data-yield`, `visibility: hidden`).
- It is re-read by a ResizeObserver on the plot, the label and the circle, and once `document.fonts.ready` resolves. No fixed width anywhere, so it holds at any zoom.

The ordinary chart, the first point, Sent and How it's going are unchanged: there `todayRight` is null and the old placement renders.

**Lock DCU-2** (source): the rule is measured, 8px, Between-only, re-read on resize and fonts, with the neighbour giving way. A server render runs no layout effect, so the placement itself is locked by the measurement's K2.

## Measurement — tests/e2e/dashCleanup.measure.ts (emulator), 1280×800 and 1512×982, all three modes

Accounts: first-today, one-closed, three-closed, ready-week (six). The four Between rounds readings are the population, asserted at 4.

- **K1:** pill clear of title; toggle clear of title; nothing outside the band; no two drawn axis labels meet; every axis label inside the plot; no horizontal overflow.
- **K2:** on Between rounds the "Today" label is at least 8px from the 0 circle's ring.

| Run | Readings | Failing |
|---|---|---|
| Before (ledger before/ledger/card.json) | 144 | 4 × K2 (apart 0px, both accounts, both sizes); also 2 from my own spec counting no axis on the first point, fixed by reading its `first-axis` |
| After (ledger after/ledger/card.json) | 144 | 0 |

After, at both sizes: "Today" is 8px clear of the ring (1512: 1024.2–1060.7 against 1068.7). "23 Nov" gives way on one-closed; nothing does on three-closed.

The K2 red-before is the before run, against the unfixed build. One intermediate after run failed K1 on "23 Nov × Today", which is why the neighbour rule exists.

**Shots** (the Between rounds card): before/shots/ and after/shots/, {one-closed,three-closed}-{1280,1512}.png.

## Decisions for Nick

1. **"23 Nov" gives way on one-closed so "Today" can move.** The alternative is moving the neighbour left too, which crowds the next one. Say if you'd rather keep every date and shorten "Today".
2. **Sent's lone "Today" (one query, one week) runs past the plot's right edge.** It was there before; Sent was out of scope. It is a one-line fix, the same right-align the other last labels use.
3. **Three-closed at 1280: the Between rounds headline's last line ("round.") touches the plateau.** It was there before; it is the Between rounds headroom (`BETWEEN_HEADROOM` 1.6), not this pass's label.

## Deferrals

- Sent's lone-week "Today" label (decision 2). Owner: the next chart pass, on your word.
- The headline / plateau at 1280 (decision 3). Owner: the next chart pass.
- `lib/oneScreen` still carries `monotonePath`, `ChartEvent`, `bindEvents` and the like, which served the retired chart. Some may now have no live reader. Owner: a later lib sweep; not checked here beyond `hermiteCoeffs`.

## Dev

- Dev had not moved: it still served `bd9b64234`, this branch's base. The dev line is this branch's tip, pushed as **`dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1`** (980b37ca6).
- Deployed from a clean checkout of that pushed tip. Dev serves **`index--wZG1vWy.js`**, `release:"980b37ca6"`, verified against the build: https://scriptally-dev.web.app
- Gates on that tree: tsc 0; build clean; Vitest 1 failed (Phase 6, baseline) / 14292 passed.
